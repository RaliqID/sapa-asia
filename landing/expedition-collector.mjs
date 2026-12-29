import { getCountryPhoto } from './asia-facts.mjs';

const POSTCARD_STORAGE_PREFIX = 'sapa-asia.collector-postcards.v1.';

export const RANK_MATERIALS = Object.freeze({
  bronze: { label: 'Perunggu', color: '#b87343', metalness: 0.72, roughness: 0.34, emissive: '#3b1e0a', emissiveIntensity: 0.08, tokens: 1 },
  silver: { label: 'Perak', color: '#cbd4d8', metalness: 0.85, roughness: 0.24, emissive: '#223138', emissiveIntensity: 0.06, tokens: 2 },
  gold: { label: 'Emas', color: '#f0bd52', metalness: 0.72, roughness: 0.26, emissive: '#6e4706', emissiveIntensity: 0.24, tokens: 3 },
  platinum: { label: 'Platinum', color: '#d8e4ec', metalness: 0.92, roughness: 0.16, emissive: '#203a48', emissiveIntensity: 0.16, tokens: 4 },
  legend: { label: 'Legenda', color: '#f6cb64', metalness: 0.94, roughness: 0.14, emissive: '#784c06', emissiveIntensity: 0.26, tokens: 6 },
});

export const SECRET_POSTCARDS = Object.freeze([
  {
    id: 'silk-caravan',
    title: 'Karavan Sutra Samarkand',
    origin: 'Uzbekistan · Asia Tengah',
    countryId: 'UZB',
    edition: 'Arsip 01 · Terbuka Awal',
    requirement: 'Jelajahi minimal 1 negara Asia',
    unlockCheck: m => m.visitedCount >= 1 || m.totalXp >= 10,
    fact: 'Sepanjang Jalur Sutra, kota oasis seperti Samarkand tidak hanya memperdagangkan kain sutra, tetapi juga kertas, astronomi, rempah, dan kosakata serapan yang kini masih dipakai di berbagai bahasa Asia.',
    curatedNote: 'Hanya tersedia di Markas Kolektor Meja 3D sebagai kartu pembuka arsip perjalananmu.',
  },
  {
    id: 'tea-ritual',
    title: 'Etika Cawan Pertama',
    origin: 'Jepang · Azerbaijan · Arab Saudi',
    countryId: 'JPN',
    edition: 'Arsip 02 · Jamuan Lokal',
    requirement: 'Jelajahi 3 negara Asia',
    unlockCheck: m => m.visitedCount >= 3,
    fact: 'Di Azerbaijan, teh hitam disajikan dalam gelas armudu berbentuk pir agar panasnya bertahan. Di Arab Saudi, menggoyangkan cangkir qahwa pelan menandakan sudah cukup. Di Jepang, ruang teh mengajarkan hening dan hormat pada musim.',
    curatedNote: 'Tiga bahasa jamuan berbeda, satu pesan yang sama: tamu selalu disambut sebelum bicara urusan.',
  },
  {
    id: 'script-mosaic',
    title: 'Mozaik Lima Aksara Asia',
    origin: 'Lintas Kawasan · 48 Bahasa',
    countryId: 'KOR',
    edition: 'Arsip 03 · Kaligrafi & Bunyi',
    requirement: 'Raih 100 XP atau tuntaskan 1 topik bahasa',
    unlockCheck: m => m.totalXp >= 100 || m.completedTopics >= 1,
    fact: 'Asia adalah rumah bagi rumpun aksara paling beragam di dunia: logogram Hanzi di Timur, Hangul yang dirancang secara fonetik pada abad ke-15 di Korea, aksara Arab yang ditulis kanan ke kiri, hingga abugida Brahmi di Selatan dan Tenggara.',
    curatedNote: 'Bandingkan aksara ini langsung di sampul buku 3D dengan mengganti negara di bilah atas.',
  },
  {
    id: 'himalaya-passes',
    title: 'Lintas Puncak Himalaya',
    origin: 'Nepal · Bhutan · Asia Selatan',
    countryId: 'BTN',
    edition: 'Arsip 04 · Catatan Ketinggian',
    requirement: 'Kumpulkan 2 stempel atau cap 1 negara Quest',
    unlockCheck: m => m.totalStamps >= 2 || m.questStampCount >= 1,
    fact: 'Di Bhutan dan dataran tinggi Himalaya, arah berjalan mengelilingi stupa dilakukan searah jarum jam, sementara kata "la" ditambahkan di akhir sapaan Kuzu zangpo la sebagai tanda kesopanan tinggi kepada lawan bicara.',
    curatedNote: 'Koleksi eksklusif yang membuka kisah geografi vertikal Asia di atas meja ekspedisi.',
  },
  {
    id: 'archipelago-winds',
    title: 'Angin Muson Nusantara',
    origin: 'Indonesia · Singapura · Asia Tenggara',
    countryId: 'IDN',
    edition: 'Arsip 05 · Peta Maritim',
    requirement: 'Jelajahi 8 negara atau capai Level 3',
    unlockCheck: m => m.visitedCount >= 8 || m.level >= 3,
    fact: 'Jalur laut Asia Tenggara berkembang mengikuti pergantian angin muson setengah tahunan. Kapal dagang berlayar ke timur saat musim barat dan kembali ke barat saat musim timur, mempertemukan bahasa, kuliner, dan arsitektur pesisir.',
    curatedNote: 'Pada meja 3D, benang rute emas menghubungkan seluruh titik perjalanan Asia yang sudah kamu lalui.',
  },
  {
    id: 'grand-collector',
    title: 'Surat Kurator Legenda Asia',
    origin: 'Edisi Emas · Kolektor Penuh',
    countryId: 'TUR',
    edition: 'Arsip 06 · Edisi Kurator',
    requirement: 'Kumpulkan 10 stempel atau capai Level 5',
    unlockCheck: m => m.totalStamps >= 10 || m.level >= 5,
    fact: 'Dari selat Bosphorus yang membelah dua benua hingga kepulauan timur di Samudra Pasifik, setiap sapaan lokal membuka pintu yang tidak bisa digantikan oleh peta biasa.',
    curatedNote: 'Membuka lencana edisi emas pada Poster Perjalanan yang dapat diunduh dari Meja 3D.',
  },
]);

export function loadOpenedPostcards(userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(POSTCARD_STORAGE_PREFIX + (userId || 'guest')) || '[]');
    return Array.isArray(raw) ? [...new Set(raw.filter(id => typeof id === 'string'))] : [];
  } catch {
    return [];
  }
}

export function saveOpenedPostcards(userId, ids) {
  try {
    localStorage.setItem(POSTCARD_STORAGE_PREFIX + (userId || 'guest'), JSON.stringify([...new Set(ids)]));
  } catch {
    // Storage quota fallback.
  }
}

export function clearOpenedPostcards(userId) {
  try {
    localStorage.removeItem(POSTCARD_STORAGE_PREFIX + (userId || 'guest'));
  } catch {
    // Ignore storage errors.
  }
}

export function evaluateCollectorPostcards(metrics, openedIds = []) {
  const openedSet = new Set(openedIds || []);
  const items = SECRET_POSTCARDS.map(card => {
    const unlocked = Boolean(card.unlockCheck(metrics));
    const opened = unlocked && openedSet.has(card.id);
    return {
      ...card,
      photo: getCountryPhoto(card.countryId),
      unlocked,
      opened,
    };
  });
  return {
    items,
    unlockedCount: items.filter(i => i.unlocked).length,
    openedCount: items.filter(i => i.opened).length,
    totalCount: items.length,
  };
}

export function resolveRankVisual(rankId = 'bronze', totalStamps = 0) {
  const cfg = RANK_MATERIALS[rankId] || RANK_MATERIALS.bronze;
  const tokenCount = Math.min(6, Math.max(cfg.tokens, Math.ceil((Number(totalStamps) || 0) / 2)));
  return { ...cfg, id: RANK_MATERIALS[rankId] ? rankId : 'bronze', tokenCount };
}

function createPostcardTexture(CanvasTexture, SRGBColorSpace, index) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 356;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isCurator = index === 5;
  const stampColors = ['#9d4b37', '#265c49', '#2f4b6e', '#a47024', '#6b3e5b', '#8d2d23'];
  const stampCodes = ['UZB', 'JPN', 'KOR', 'BTN', 'IDN', 'TUR'];
  const stampCol = stampColors[index % stampColors.length];
  const code = stampCodes[index % stampCodes.length];

  // Cotton cardstock base
  ctx.fillStyle = isCurator ? '#f2e4c2' : (index % 2 === 0 ? '#faf4e6' : '#f4eedd');
  ctx.fillRect(0, 0, 512, 356);

  // Subtle double editorial border
  ctx.strokeStyle = isCurator ? '#9a6d1f' : '#213f33';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 320);
  ctx.strokeStyle = isCurator ? 'rgba(154, 109, 31, 0.5)' : 'rgba(168, 126, 52, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(27, 27, 458, 302);

  // Vertical postcard divider
  ctx.strokeStyle = 'rgba(33, 63, 51, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(256, 48);
  ctx.lineTo(256, 308);
  ctx.stroke();

  // Left half: archive header, compass rose, editorial copy
  ctx.fillStyle = '#7e5516';
  ctx.font = '700 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(`ARSIP 0${index + 1}`, 46, 68);

  ctx.fillStyle = '#183329';
  ctx.font = '600 24px Georgia, serif';
  ctx.fillText('Sapa Asia', 46, 104);

  ctx.strokeStyle = 'rgba(154, 109, 31, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(146, 198, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(146, 136);
  ctx.lineTo(146, 260);
  ctx.moveTo(84, 198);
  ctx.lineTo(208, 198);
  ctx.stroke();

  ctx.fillStyle = isCurator ? '#9a6d1f' : '#265c49';
  ctx.beginPath();
  ctx.moveTo(146, 152);
  ctx.lineTo(156, 198);
  ctx.lineTo(146, 244);
  ctx.lineTo(136, 198);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#4e635a';
  ctx.font = '500 13px system-ui, -apple-system, sans-serif';
  ctx.fillText('KOLEKSI KURATOR MEJA 3D', 46, 294);

  // Right half: perforated postage stamp + wavy ink postmark + address lines
  ctx.fillStyle = '#fff9ec';
  ctx.fillRect(388, 44, 78, 96);
  ctx.strokeStyle = 'rgba(33, 63, 51, 0.35)';
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(388, 44, 78, 96);
  ctx.setLineDash([]);

  ctx.fillStyle = stampCol;
  ctx.fillRect(396, 52, 62, 60);
  ctx.fillStyle = '#faf4e6';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText(code, 408, 88);
  ctx.fillStyle = '#2b3d35';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText('ASIA', 413, 129);

  // Circular postmark & wavy cancellation lines
  ctx.strokeStyle = 'rgba(24, 51, 41, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(366, 92, 26, 0, Math.PI * 2);
  ctx.stroke();
  for (let row = 0; row < 3; row += 1) {
    const yy = 80 + row * 12;
    ctx.beginPath();
    ctx.moveTo(286, yy);
    ctx.quadraticCurveTo(304, yy - 5, 322, yy);
    ctx.quadraticCurveTo(340, yy + 5, 358, yy);
    ctx.stroke();
  }

  // Sepia address lines
  ctx.strokeStyle = 'rgba(72, 60, 42, 0.38)';
  ctx.lineWidth = 1.6;
  for (let line = 0; line < 4; line += 1) {
    const yy = 192 + line * 30;
    ctx.beginPath();
    ctx.moveTo(282, yy);
    ctx.lineTo(464, yy);
    ctx.stroke();
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createCoinFaceTexture(CanvasTexture, SRGBColorSpace) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  // Recessed ring shading for engraved medallion relief
  ctx.strokeStyle = 'rgba(72, 48, 12, 0.48)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 252, 238, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  // 4-point compass emblem
  ctx.fillStyle = 'rgba(84, 56, 14, 0.56)';
  ctx.beginPath();
  ctx.moveTo(128, 48);
  ctx.lineTo(146, 110);
  ctx.lineTo(208, 128);
  ctx.lineTo(146, 146);
  ctx.lineTo(128, 208);
  ctx.lineTo(110, 146);
  ctx.lineTo(48, 128);
  ctx.lineTo(110, 110);
  ctx.closePath();
  ctx.fill();

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createCollectorDeskProps(three, scene, model) {
  const {
    Box3, BoxGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry,
    Group, Mesh, MeshStandardMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3,
  } = three;

  const wood = model.getObjectByName('wood');
  const mission = model.getObjectByName('mission');
  model.updateMatrixWorld(true);

  const woodBox = wood ? new Box3().setFromObject(wood) : new Box3(new Vector3(-6, 0, -4), new Vector3(6, 0, 4));
  const deskTopY = woodBox.max.y;

  const root = new Group();
  root.name = 'collector-props';
  scene.add(root);

  // 1. Sculpted Velvet & Brass Rank Medallion Coaster in front of Passport (clear of stamp handle)
  const medalGroup = new Group();
  medalGroup.name = 'collector-medal-stand';
  medalGroup.position.set(3.45, deskTopY, 2.08);

  const brassRimMat = new MeshStandardMaterial({ color: '#c49849', metalness: 0.84, roughness: 0.28 });
  const velvetMat = new MeshStandardMaterial({ color: '#183328', roughness: 0.82, metalness: 0.04 });

  const coasterBase = new Mesh(new CylinderGeometry(0.41, 0.44, 0.052, 32), brassRimMat);
  coasterBase.position.y = 0.026;
  coasterBase.castShadow = true;
  coasterBase.receiveShadow = true;
  coasterBase.userData.deskTarget = 'passport';
  medalGroup.add(coasterBase);

  const velvetPad = new Mesh(new CylinderGeometry(0.365, 0.365, 0.02, 32), velvetMat);
  velvetPad.position.y = 0.052;
  velvetPad.receiveShadow = true;
  velvetPad.userData.deskTarget = 'passport';
  medalGroup.add(velvetPad);

  const brassLip = new Mesh(new TorusGeometry(0.382, 0.016, 10, 36), brassRimMat);
  brassLip.rotation.x = Math.PI / 2;
  brassLip.position.y = 0.058;
  brassLip.userData.deskTarget = 'passport';
  medalGroup.add(brassLip);

  const coinFaceTex = createCoinFaceTexture(CanvasTexture, SRGBColorSpace);
  const coinMat = new MeshStandardMaterial({
    color: '#b87343', metalness: 0.78, roughness: 0.3, emissive: '#3b1e0a', emissiveIntensity: 0.08,
  });
  const coinTopMat = coinFaceTex
    ? new MeshStandardMaterial({
      color: '#b87343', map: coinFaceTex, metalness: 0.76, roughness: 0.28, emissive: '#3b1e0a', emissiveIntensity: 0.06,
    })
    : coinMat;

  const coins = [];
  for (let i = 0; i < 6; i += 1) {
    const coin = new Mesh(
      new CylinderGeometry(0.195, 0.205, 0.044, 28),
      [coinMat, coinTopMat, coinMat],
    );
    const dx = (i % 2 === 0 ? -1 : 1) * (i * 0.012);
    const dz = ((i % 3) - 1) * 0.014;
    coin.position.set(dx, 0.084 + i * 0.046, dz);
    coin.rotation.y = i * 0.48;
    coin.castShadow = true;
    coin.receiveShadow = true;
    coin.userData.deskTarget = 'passport';
    coin.visible = i === 0;
    medalGroup.add(coin);
    coins.push(coin);
  }
  root.add(medalGroup);

  // 2. Vintage Asia Collector Postcards Fanned in front-center below Peta Asia (always in frame)
  const postcardGroup = new Group();
  postcardGroup.name = 'collector-postcards';
  postcardGroup.position.set(0.22, deskTopY, 2.14);

  const cardEdgeMat = new MeshStandardMaterial({ color: '#e6d8be', roughness: 0.76, metalness: 0.03 });
  const sealMat = new MeshStandardMaterial({ color: '#8f2e24', roughness: 0.42, metalness: 0.08 });
  const postcards = [];
  for (let i = 0; i < 6; i += 1) {
    const card = new Group();
    const topTex = createPostcardTexture(CanvasTexture, SRGBColorSpace, i);
    const topMat = topTex
      ? new MeshStandardMaterial({ map: topTex, roughness: 0.68, metalness: 0.04 })
      : cardEdgeMat;
    const base = new Mesh(
      new BoxGeometry(1.06, 0.018, 0.74),
      [cardEdgeMat, cardEdgeMat, topMat, cardEdgeMat, cardEdgeMat, cardEdgeMat],
    );
    base.castShadow = true;
    base.receiveShadow = true;
    base.userData.deskTarget = 'postcards';
    card.add(base);

    if (i === 5) {
      const waxSeal = new Mesh(new CylinderGeometry(0.056, 0.064, 0.018, 20), sealMat);
      waxSeal.position.set(-0.37, 0.015, 0.215);
      waxSeal.castShadow = true;
      waxSeal.userData.deskTarget = 'postcards';
      card.add(waxSeal);
    }

    card.position.set((i - 2.5) * 0.065, 0.009 + i * 0.021, (i % 2 === 0 ? 0.025 : -0.025) - i * 0.012);
    card.rotation.y = -0.22 + i * 0.085;
    card.visible = i === 0;
    postcardGroup.add(card);
    postcards.push(card);
  }
  root.add(postcardGroup);

  // 3. Delicate Antique-Brass Route Threads curving softly between Map pin necks
  const routeArcs = [];
  const routeMat = new MeshStandardMaterial({
    color: '#d8a64d', metalness: 0.88, roughness: 0.24, emissive: '#6e4308', emissiveIntensity: 0.16,
  });
  const pinA = model.getObjectByName('pin-observe-cap');
  const pinB = model.getObjectByName('pin-ask-cap');
  const pinC = model.getObjectByName('pin-station-cap');
  if (pinA && pinB && pinC && mission) {
    const pts = [pinA, pinB, pinC].map(p => {
      const v = p.getWorldPosition(new Vector3());
      v.y -= 0.07;
      return v;
    });
    for (const [p1, p2, lift] of [[pts[0], pts[1], 0.15], [pts[1], pts[2], 0.18]]) {
      const mid = new Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      mid.y = Math.max(p1.y, p2.y) + lift;
      const curve = new CatmullRomCurve3([p1.clone(), mid, p2.clone()]);
      const arc = new Mesh(new TubeGeometry(curve, 32, 0.012, 10, false), routeMat);
      arc.visible = false;
      arc.userData.deskTarget = 'mission';
      root.add(arc);
      routeArcs.push(arc);
    }
  }

  const interactiveMeshes = [];
  medalGroup.traverse(c => { if (c.isMesh) interactiveMeshes.push(c); });
  postcardGroup.traverse(c => { if (c.isMesh) interactiveMeshes.push(c); });

  let lastSig = '';
  function sync(theme = {}) {
    const rankId = theme.rankId || 'bronze';
    const totalStamps = Number(theme.totalStamps) || 0;
    const unlockedCards = Math.max(1, Math.min(6, Number(theme.unlockedPostcards) || 1));
    const visitedCount = Number(theme.visitedCount) || 0;
    const sig = `${rankId}:${totalStamps}:${unlockedCards}:${visitedCount}`;
    if (sig === lastSig) return false;
    lastSig = sig;

    const vis = resolveRankVisual(rankId, totalStamps);
    for (const mat of [coinMat, coinTopMat]) {
      if (mat === coinMat || coinTopMat !== coinMat) {
        mat.color.set(vis.color);
        mat.metalness = vis.metalness;
        mat.roughness = vis.roughness;
        mat.emissive.set(vis.emissive);
        mat.emissiveIntensity = vis.emissiveIntensity;
      }
    }
    coins.forEach((c, idx) => { c.visible = idx < vis.tokenCount; });
    postcards.forEach((card, idx) => { card.visible = idx < unlockedCards; });
    if (routeArcs[0]) routeArcs[0].visible = visitedCount >= 1;
    if (routeArcs[1]) routeArcs[1].visible = visitedCount >= 5;
    return true;
  }

  return { root, interactiveMeshes, sync };
}

export function renderPostcardsTabHtml({ postcardState, isGoldCollector, focusNotice }) {
  const { items, unlockedCount, openedCount, totalCount } = postcardState;
  return `
    <div class="me-panel-section">
      <div class="me-panel-head-copy">
        <span class="me-kicker">Eksklusif Markas Kolektor · Meja 3D</span>
        <h2>Kartu Pos Rahasia (${unlockedCount}/${totalCount})</h2>
        <p>Setiap kartu memuat catatan kurasi eksklusif lintas kawasan Asia yang hanya bisa dibuka segelnya dari Meja Ekspedisi 3D.</p>
      </div>
      <div class="me-kpi-strip">
        <div><small>Terbuka</small><strong>${unlockedCount} / ${totalCount}</strong></div>
        <div><small>Segel dibuka</small><strong>${openedCount} / ${totalCount}</strong></div>
      </div>
      ${focusNotice ? `<p class="me-stamp-notice" role="status">${focusNotice}</p>` : ''}
      <div class="me-postcard-list">
        ${items.map(card => {
          const stateCls = card.opened ? 'is-opened' : (card.unlocked ? 'is-ready' : 'is-locked');
          return `
            <article class="me-postcard-card ${stateCls}">
              <div class="me-postcard-top">
                ${card.photo ? `<img src="${card.photo}" alt="${card.title}" width="58" height="58" loading="lazy">` : ''}
                <div class="me-postcard-meta">
                  <span class="me-postcard-edition">${card.edition}</span>
                  <h3>${card.title}</h3>
                  <small>${card.origin}</small>
                </div>
              </div>
              ${card.opened
                ? `<div class="me-postcard-body"><p>${card.fact}</p><em>${card.curatedNote}</em></div>`
                : card.unlocked
                  ? `<div class="me-postcard-lock-row"><span>Siap dibuka segelnya</span><button type="button" class="me-btn-primary" data-open-postcard="${card.id}">Buka Segel</button></div>`
                  : `<div class="me-postcard-lock-row"><span>Syarat: ${card.requirement}</span><small>Terkunci</small></div>`}
            </article>`;
        }).join('')}
      </div>
    </div>
    <div class="me-panel-section">
      <div class="me-subhead"><h3>Poster Perjalanan Kolektor</h3><span>${isGoldCollector ? 'Edisi Emas' : 'Edisi Klasik'}</span></div>
      <p class="me-muted-line">Unduh poster PNG 1200×760 berisi peringkat Rank, total XP, negara yang telah dijelajahi, dan jumlah kartu pos rahasiamu.</p>
      <button type="button" class="me-btn-primary me-poster-export-btn" id="me-export-poster-btn">Unduh Poster Perjalanan (PNG)</button>
    </div>`;
}

export function exportCollectorPosterPng({
  explorerName = 'Penjelajah',
  rankLabel = 'Perunggu',
  level = 1,
  levelName = 'Awal Ekspedisi',
  totalXp = 0,
  visitedCount = 0,
  totalStamps = 0,
  unlockedPostcards = 1,
  totalPostcards = 6,
  countryIds = [],
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const isGold = totalStamps >= 10 || level >= 5;
  ctx.fillStyle = isGold ? '#132820' : '#faf4e4';
  ctx.fillRect(0, 0, 1200, 760);

  // Outer editorial border
  ctx.strokeStyle = isGold ? '#ebad57' : '#172e27';
  ctx.lineWidth = 6;
  ctx.strokeRect(32, 32, 1136, 696);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = isGold ? 'rgba(235, 173, 87, 0.45)' : 'rgba(23, 46, 39, 0.35)';
  ctx.strokeRect(46, 46, 1108, 668);

  // Header
  ctx.fillStyle = isGold ? '#f3c67c' : '#824b0e';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('MARKAS KOLEKTOR · SAPA ASIA', 86, 112);

  ctx.fillStyle = isGold ? '#f5efe1' : '#122922';
  ctx.font = '400 62px Georgia, serif';
  ctx.fillText('Poster Perjalanan', 86, 186);

  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = isGold ? '#8ee4bf' : '#1c5f47';
  ctx.fillText(`${explorerName} · Tier ${rankLabel}`, 86, 236);

  ctx.font = '400 21px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = isGold ? '#c4d8cf' : '#355147';
  ctx.fillText(`Lv. ${level} (${levelName}) · ${totalXp} XP Terpadu`, 86, 274);

  // Gold constellation route line across right-top
  const routePts = [[780, 210], [880, 145], [985, 220], [1085, 140]];
  ctx.strokeStyle = isGold ? '#f3c67c' : '#9f6716';
  ctx.lineWidth = 3;
  ctx.beginPath();
  routePts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  routePts.forEach(([x, y]) => {
    ctx.fillStyle = isGold ? '#f6cb64' : '#172e27';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  // 4 stat boxes
  const stats = [
    ['Negara Dijelajahi', `${visitedCount} / 48`],
    ['Stempel Terkumpul', `${totalStamps}`],
    ['Kartu Pos Rahasia', `${unlockedPostcards} / ${totalPostcards}`],
    ['Total XP', `${totalXp} XP`],
  ];
  stats.forEach(([label, val], i) => {
    const x = 86 + i * 260;
    const y = 336;
    ctx.fillStyle = isGold ? '#1c382d' : '#ffffff';
    ctx.fillRect(x, y, 238, 128);
    ctx.strokeStyle = isGold ? 'rgba(235, 173, 87, 0.45)' : '#d2c2a1';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 238, 128);
    ctx.fillStyle = isGold ? '#bfd3ca' : '#436055';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(label, x + 22, y + 42);
    ctx.fillStyle = isGold ? '#f6cb64' : '#122922';
    ctx.font = '400 42px Georgia, serif';
    ctx.fillText(val, x + 22, y + 98);
  });

  // Stamp chip strip
  ctx.fillStyle = isGold ? '#f3c67c' : '#824b0e';
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('JEJAK NEGARA TERKUMPUL', 86, 526);
  const sample = (countryIds.length ? countryIds : ['ASIA']).slice(0, 14);
  sample.forEach((iso, i) => {
    const col = i % 7;
    const row = Math.floor(i / 7);
    const x = 86 + col * 146;
    const y = 550 + row * 52;
    ctx.fillStyle = isGold ? '#234437' : '#e9f5ef';
    ctx.fillRect(x, y, 130, 38);
    ctx.strokeStyle = isGold ? '#ebad57' : '#1c5f47';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, 130, 38);
    ctx.fillStyle = isGold ? '#f5efe1' : '#122922';
    ctx.font = '700 17px system-ui, -apple-system, sans-serif';
    ctx.fillText(iso, x + 42, y + 25);
  });

  // Footer
  ctx.fillStyle = isGold ? '#b7cfc4' : '#4a665b';
  ctx.font = '400 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Dicetak dari Meja Ekspedisi 3D Sapa Asia · ${new Date().toLocaleDateString('id-ID')}`, 86, 690);

  const link = document.createElement('a');
  link.download = 'sapa-asia-poster-kolektor.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
  return true;
}
