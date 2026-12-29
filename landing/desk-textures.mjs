import { ASIA_FACTS } from './asia-facts.mjs';
import { getLocale, onLocaleChange, readStoredLocale, translateString } from './i18n.mjs';

const isEnLocale = () => (
  getLocale() === 'en'
  || (typeof document !== 'undefined' && !document.documentElement?.dataset?.locale && readStoredLocale() === 'en')
);
const trDesk = text => (isEnLocale() ? translateString(String(text || ''), 'en') : String(text || ''));

let geoCachePromise = null;

function loadAsiaGeoFeatures() {
  if (geoCachePromise) return geoCachePromise;
  geoCachePromise = fetch('/assets/geo/asia-admin0.geojson')
    .then(res => (res.ok ? res.json() : null))
    .then(json => {
      const features = Array.isArray(json?.features) ? json.features : [];
      const byId = new Map();
      for (const feat of features) {
        const id = feat?.properties?.id;
        if (id) byId.set(id, feat);
      }
      return { features, byId };
    })
    .catch(() => ({ features: [], byId: new Map() }));
  return geoCachePromise;
}

function getFeatureRings(feature) {
  const geom = feature?.geometry;
  if (!geom) return [];
  if (geom.type === 'Polygon') return geom.coordinates;
  if (geom.type === 'MultiPolygon') return geom.coordinates.flat();
  return [];
}

function computeGeoBounds(features) {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const feat of features) {
    for (const ring of getFeatureRings(feat)) {
      for (const pt of ring) {
        const lon = pt[0];
        const lat = pt[1];
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    }
  }
  if (!Number.isFinite(minLon)) return { minLon: 25, maxLon: 150, minLat: -11, maxLat: 56 };
  return { minLon, maxLon, minLat, maxLat };
}

function createProjector(bounds, box) {
  const midLat = ((bounds.minLat + bounds.maxLat) * 0.5) * (Math.PI / 180);
  const cosLat = Math.max(0.35, Math.cos(midLat));
  const spanX = Math.max(0.25, (bounds.maxLon - bounds.minLon) * cosLat);
  const spanY = Math.max(0.25, bounds.maxLat - bounds.minLat);
  const scale = Math.min(box.w / spanX, box.h / spanY);
  const drawW = spanX * scale;
  const drawH = spanY * scale;
  const offX = box.x + (box.w - drawW) * 0.5;
  const offY = box.y + (box.h - drawH) * 0.5;
  return (lon, lat) => [
    offX + (lon - bounds.minLon) * cosLat * scale,
    offY + (bounds.maxLat - lat) * scale,
  ];
}

function traceFeaturePath(ctx, feature, project) {
  ctx.beginPath();
  for (const ring of getFeatureRings(feature)) {
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = project(ring[i][0], ring[i][1]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
}

function wrapTextLines(ctx, text, maxWidth, maxLines = 4) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function drawFittedText(ctx, text, { x, y, maxWidth, baseSize, fontFamily, weight = '400' }) {
  let size = baseSize;
  const clean = String(text || '');
  while (size > 20) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(clean).width <= maxWidth) break;
    size -= 3;
  }
  ctx.fillText(clean, x, y);
  return size;
}

function paintPaperBase(ctx, w, h, spineSide) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#f7f0de');
  grad.addColorStop(0.55, '#f2e8d0');
  grad.addColorStop(1, '#e8dbc0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const shadowX0 = spineSide === 'right' ? w * 0.82 : 0;
  const shadowX1 = spineSide === 'right' ? w : w * 0.18;
  const spineGrad = ctx.createLinearGradient(shadowX0, 0, shadowX1, 0);
  if (spineSide === 'right') {
    spineGrad.addColorStop(0, 'rgba(60, 42, 22, 0)');
    spineGrad.addColorStop(1, 'rgba(60, 42, 22, 0.22)');
  } else {
    spineGrad.addColorStop(0, 'rgba(60, 42, 22, 0.22)');
    spineGrad.addColorStop(1, 'rgba(60, 42, 22, 0)');
  }
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(110, 86, 54, 0.13)';
  ctx.lineWidth = 1.5;
  for (let y = 340; y < h - 64; y += 44) {
    ctx.beginPath();
    ctx.moveTo(46, y);
    ctx.lineTo(w - 46, y);
    ctx.stroke();
  }
}

function drawCompassEmblem(ctx, cx, cy, r, strokeColor, accentColor) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const outer = i % 2 === 0 ? r * 0.92 : r * 0.54;
    const inner = r * 0.18;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    ctx.lineTo(Math.cos(angle + Math.PI / 8) * inner, Math.sin(angle + Math.PI / 8) * inner);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? accentColor : strokeColor;
    ctx.fill();
  }
  ctx.restore();
}

function pickMotifKind(countryId, region) {
  if (countryId === 'JPN') return 'torii';
  if (['IDN', 'KHM', 'THA', 'MMR', 'LAO', 'LKA'].includes(countryId)) return 'temple';
  if (['SGP', 'ARE', 'QAT', 'BHR', 'KWT'].includes(countryId)) return 'arch-modern';
  if (region === 'Asia Barat' || ['PAK', 'BGD', 'BRN', 'MYS', 'MDV', 'AFG', 'IRN'].includes(countryId)) return 'dome';
  if (region === 'Asia Tengah' || countryId === 'MNG') return 'yurt';
  if (region === 'Asia Selatan') return 'stupa';
  return 'pavilion';
}

function drawCountrySketch(ctx, cx, cy, kind) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#33463c';
  ctx.fillStyle = 'rgba(20, 48, 39, 0.08)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'torii') {
    ctx.beginPath();
    ctx.moveTo(-115, -52); ctx.quadraticCurveTo(0, -34, 115, -52);
    ctx.moveTo(-98, -22); ctx.lineTo(98, -22);
    ctx.moveTo(-66, -42); ctx.lineTo(-72, 74);
    ctx.moveTo(66, -42); ctx.lineTo(72, 74);
    ctx.moveTo(0, -40); ctx.lineTo(0, -22);
    ctx.stroke();
  } else if (kind === 'temple') {
    ctx.beginPath();
    ctx.moveTo(-110, 74); ctx.lineTo(110, 74);
    ctx.moveTo(-88, 74); ctx.lineTo(-88, 42); ctx.lineTo(88, 42); ctx.lineTo(88, 74);
    ctx.moveTo(-62, 42); ctx.lineTo(-62, 10); ctx.lineTo(62, 10); ctx.lineTo(62, 42);
    ctx.moveTo(-36, 10); ctx.lineTo(-28, -26); ctx.lineTo(28, -26); ctx.lineTo(36, 10);
    ctx.moveTo(-14, -26); ctx.lineTo(0, -76); ctx.lineTo(14, -26);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'dome') {
    ctx.beginPath();
    ctx.moveTo(-114, 74); ctx.lineTo(114, 74);
    ctx.moveTo(-70, 74); ctx.lineTo(-70, 8); ctx.bezierCurveTo(-70, -56, 0, -68, 0, -82);
    ctx.bezierCurveTo(0, -68, 70, -56, 70, 8); ctx.lineTo(70, 74);
    ctx.moveTo(-96, 74); ctx.lineTo(-96, -42); ctx.lineTo(-88, -64); ctx.lineTo(-80, -42); ctx.lineTo(-80, 74);
    ctx.moveTo(80, 74); ctx.lineTo(80, -42); ctx.lineTo(88, -64); ctx.lineTo(96, -42); ctx.lineTo(96, 74);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'yurt') {
    ctx.beginPath();
    ctx.moveTo(-110, 74); ctx.lineTo(110, 74);
    ctx.moveTo(-92, 74); ctx.lineTo(-92, 10); ctx.quadraticCurveTo(0, -74, 92, 10); ctx.lineTo(92, 74);
    ctx.moveTo(-24, 74); ctx.lineTo(-24, 24); ctx.lineTo(24, 24); ctx.lineTo(24, 74);
    ctx.moveTo(-18, -32); ctx.lineTo(18, -32);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'stupa') {
    ctx.beginPath();
    ctx.moveTo(-116, 74); ctx.lineTo(116, 74);
    ctx.moveTo(-78, 74); ctx.arc(0, 52, 78, Math.PI, 0, false); ctx.lineTo(78, 74);
    ctx.moveTo(-24, -24); ctx.lineTo(24, -24); ctx.lineTo(14, -46); ctx.lineTo(-14, -46); ctx.closePath();
    ctx.moveTo(0, -46); ctx.lineTo(0, -80);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'arch-modern') {
    ctx.beginPath();
    ctx.moveTo(-112, 74); ctx.lineTo(112, 74);
    ctx.moveTo(-72, 74); ctx.lineTo(-72, -46); ctx.lineTo(-42, -58); ctx.lineTo(-42, 74);
    ctx.moveTo(-18, 74); ctx.lineTo(-18, -28); ctx.lineTo(18, -28); ctx.lineTo(18, 74);
    ctx.moveTo(42, 74); ctx.lineTo(42, -58); ctx.lineTo(72, -46); ctx.lineTo(72, 74);
    ctx.moveTo(-88, -50); ctx.quadraticCurveTo(0, -72, 88, -50);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-112, 74); ctx.lineTo(112, 74);
    ctx.moveTo(-98, -12); ctx.quadraticCurveTo(0, -68, 98, -12); ctx.lineTo(-98, -12);
    ctx.moveTo(-66, -12); ctx.lineTo(-66, 74);
    ctx.moveTo(66, -12); ctx.lineTo(66, 74);
    ctx.moveTo(-24, 74); ctx.lineTo(-24, 24); ctx.lineTo(24, 24); ctx.lineTo(24, 74);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function paintLeftPageCountry(ctx, w, theme) {
  const isEn = isEnLocale();
  const padL = 68;
  const padR = 46;
  const fact = ASIA_FACTS[theme.countryId] || {};
  ctx.fillStyle = '#8b5714';
  ctx.font = '700 18px "DM Sans", sans-serif';
  ctx.fillText(`${isEn ? 'NOTES' : 'CATATAN'} · ${trDesk(theme.region || 'ASIA').toUpperCase()}`, padL, 84);

  ctx.fillStyle = '#142a22';
  drawFittedText(ctx, trDesk(theme.countryName || theme.countryId), {
    x: padL, y: 150, maxWidth: w - padL - padR, baseSize: 58, fontFamily: '"Instrument Serif", Georgia, serif',
  });

  ctx.fillStyle = '#4a6258';
  ctx.font = '600 21px "DM Sans", sans-serif';
  ctx.fillText(`${isEn ? 'Capital' : 'Ibu kota'} · ${fact.capital || 'Asia'}`, padL, 192);

  ctx.strokeStyle = '#c89b4b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(padL, 214);
  ctx.lineTo(padL + 124, 214);
  ctx.stroke();

  drawCountrySketch(ctx, w * 0.52, 392, pickMotifKind(theme.countryId, theme.region));

  const stages = theme.countryStages || [];
  ctx.fillStyle = '#8b5714';
  ctx.font = '700 16px "DM Sans", sans-serif';
  ctx.fillText(isEn ? 'EXPEDITION STAGES' : 'TAHAPAN EKSPEDISI', padL, 548);

  stages.slice(0, 4).forEach((st, idx) => {
    const y = 594 + idx * 54;
    ctx.fillStyle = st.done ? '#185942' : '#ded1b4';
    ctx.beginPath();
    ctx.arc(padL + 15, y - 6, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = st.done ? '#faf4e4' : '#586e65';
    ctx.font = '700 14px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(st.done ? '✓' : String(idx + 1), padL + 15, y - 1);
    ctx.textAlign = 'left';

    ctx.fillStyle = st.done ? '#142a22' : '#4a6258';
    ctx.font = `${st.done ? '700' : '600'} 21px "DM Sans", sans-serif`;
    ctx.fillText(trDesk(st.label), padL + 42, y);
  });
}

function paintLeftPage(ctx, w, h, theme) {
  paintPaperBase(ctx, w, h, 'right');
  if (theme.mode === 'country' && theme.countryId) {
    paintLeftPageCountry(ctx, w, theme);
    return;
  }

  const isEn = isEnLocale();
  const pad = 64;
  ctx.fillStyle = '#8b5714';
  ctx.font = '700 18px "DM Sans", sans-serif';
  ctx.fillText(
    theme.mode === 'language-lobby'
      ? (isEn ? 'LANGUAGE CURRICULUM' : 'KURIKULUM BAHASA')
      : (isEn ? 'EXPLORER ARCHIVE · 48 COUNTRIES' : 'ARSIP PENJELAJAH · 48 NEGARA'),
    pad,
    84,
  );

  ctx.fillStyle = '#142a22';
  ctx.font = '400 56px "Instrument Serif", Georgia, serif';
  ctx.fillText(
    theme.mode === 'language-lobby'
      ? (isEn ? 'Language Studio' : 'Ruang Bahasa')
      : (isEn ? 'Asia Journal' : 'Jurnal Asia'),
    pad,
    150,
  );

  ctx.fillStyle = '#4a6258';
  ctx.font = '600 20px "DM Sans", sans-serif';
  ctx.fillText(
    theme.mode === 'language-lobby'
      ? (isEn ? '12 active languages · 48 Asian greetings' : '12 bahasa aktif · 48 sapaan Asia')
      : (isEn
        ? `${theme.visitedCount || 0} explored · ${theme.conqueredCount || 0} mastered`
        : `${theme.visitedCount || 0} dijelajahi · ${theme.conqueredCount || 0} ditaklukkan`),
    pad,
    190,
  );

  drawCompassEmblem(ctx, w * 0.51, 352, 82, '#365448', '#b87c20');

  const rows = theme.regionRows || [
    { region: 'Asia Timur', done: 0, total: 6 },
    { region: 'Asia Tenggara', done: 0, total: 11 },
    { region: 'Asia Selatan', done: 0, total: 9 },
    { region: 'Asia Tengah', done: 0, total: 5 },
    { region: 'Asia Barat', done: 0, total: 17 },
  ];
  rows.slice(0, 5).forEach((row, idx) => {
    const y = 516 + idx * 66;
    ctx.fillStyle = '#1d362c';
    ctx.font = '700 19px "DM Sans", sans-serif';
    ctx.fillText(trDesk(row.region), pad, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8b5714';
    ctx.fillText(`${row.done}/${row.total}`, w - 44, y);
    ctx.textAlign = 'left';

    const barW = w - pad - 44;
    ctx.fillStyle = '#dfd2b5';
    ctx.fillRect(pad, y + 11, barW, 9);
    ctx.fillStyle = '#1c694e';
    const pct = row.total ? Math.max(0, Math.min(1, row.done / row.total)) : 0;
    ctx.fillRect(pad, y + 11, Math.max(pct > 0 ? 14 : 0, barW * pct), 9);
  });
}

function paintRightPage(ctx, w, h, theme) {
  const isEn = isEnLocale();
  paintPaperBase(ctx, w, h, 'left');
  const pad = 54;

  if (theme.mode === 'country' && theme.countryId) {
    const fact = ASIA_FACTS[theme.countryId] || {};
    const phrase = theme.phrase || {
      script: fact.script || 'Halo',
      reading: fact.reading || '',
      meaning: fact.meaning || '',
      language: fact.language || (isEn ? 'Local Language' : 'Bahasa Lokal'),
    };

    ctx.fillStyle = '#8b5714';
    ctx.font = '700 18px "DM Sans", sans-serif';
    ctx.fillText(`${isEn ? 'LANGUAGE NOTES' : 'CATATAN BAHASA'} · ${trDesk(phrase.language || (isEn ? 'LOCAL' : 'LOKAL')).toUpperCase()}`, pad, 84);

    ctx.fillStyle = '#142a22';
    drawFittedText(ctx, phrase.script || 'Halo', {
      x: pad, y: 178, maxWidth: w - pad * 2, baseSize: 58, fontFamily: '"DM Sans", "Segoe UI", sans-serif', weight: '700',
    });

    ctx.fillStyle = '#1b5f47';
    drawFittedText(ctx, phrase.reading || '', {
      x: pad, y: 234, maxWidth: w - pad * 2, baseSize: 34, fontFamily: '"Instrument Serif", Georgia, serif',
    });

    ctx.fillStyle = '#385247';
    ctx.font = '600 22px "DM Sans", sans-serif';
    ctx.fillText(phrase.meaning ? `“${trDesk(phrase.meaning)}”` : (isEn ? 'Signature local greeting' : 'Sapaan utama negara ini'), pad, 282);

    ctx.fillStyle = '#8b5714';
    ctx.font = '700 16px "DM Sans", sans-serif';
    ctx.fillText(isEn ? 'LOCAL ETIQUETTE' : 'ETIKA SETEMPAT', pad, 366);

    ctx.fillStyle = '#243c32';
    ctx.font = '500 22px "DM Sans", sans-serif';
    const etqLines = wrapTextLines(ctx, trDesk(fact.etiquette || fact.summary || ''), w - pad * 2, 5);
    etqLines.forEach((line, idx) => ctx.fillText(line, pad, 412 + idx * 44));

    if (theme.latestNote) {
      ctx.fillStyle = '#8b5714';
      ctx.font = '700 16px "DM Sans", sans-serif';
      ctx.fillText(isEn ? 'YOUR PERSONAL NOTE' : 'CATATAN PRIBADIMU', pad, 690);
      ctx.fillStyle = '#174e3b';
      ctx.font = '600 21px "DM Sans", sans-serif';
      const noteLines = wrapTextLines(ctx, `“${theme.latestNote}”`, w - pad * 2, 3);
      noteLines.forEach((line, idx) => ctx.fillText(line, pad, 734 + idx * 42));
    } else {
      ctx.fillStyle = '#5c7268';
      ctx.font = '600 19px "DM Sans", sans-serif';
      ctx.fillText(isEn ? 'Click this journal to play audio' : 'Klik buku ini untuk memutar audio', pad, 738);
      ctx.fillText(isEn ? '& write your expedition notes.' : '& menulis catatan ekspedisi.', pad, 774);
    }
    return;
  }

  ctx.fillStyle = '#8b5714';
  ctx.font = '700 18px "DM Sans", sans-serif';
  ctx.fillText(
    theme.mode === 'language-lobby'
      ? (isEn ? 'GREETINGS ACROSS ASIA' : 'SAPAAN LINTAS ASIA')
      : (isEn ? 'RECENT PHRASE COLLECTION' : 'KOLEKSI FRASA TERBARU'),
    pad,
    84,
  );

  const list = theme.phrases?.length
    ? theme.phrases.slice(0, 4)
    : [
        { countryName: 'Indonesia', script: 'Selamat pagi', reading: isEn ? 'Warm archipelago greeting' : 'Sapaan ramah Nusantara' },
        { countryName: 'Thailand', script: 'สวัสดี', reading: isEn ? 'Sawasdee · Hello' : 'Sawasdee · Halo' },
        { countryName: 'Korea Selatan', script: '안녕하세요', reading: 'Annyeonghaseyo' },
        { countryName: 'Arab Saudi', script: 'السلام عليكم', reading: 'As-salamu alaykum' },
      ];

  list.forEach((item, idx) => {
    const y = 166 + idx * 176;
    ctx.fillStyle = '#195f47';
    ctx.font = '700 17px "DM Sans", sans-serif';
    ctx.fillText(trDesk(item.countryName || '').toUpperCase(), pad, y);

    ctx.fillStyle = '#142a22';
    drawFittedText(ctx, item.script || '', {
      x: pad, y: y + 48, maxWidth: w - pad * 2, baseSize: 38, fontFamily: '"DM Sans", "Segoe UI", sans-serif', weight: '700',
    });

    ctx.fillStyle = '#4a6258';
    ctx.font = '500 20px "DM Sans", sans-serif';
    ctx.fillText(String(item.reading || item.meaning || '').slice(0, 34), pad, y + 84);
  });
}

function paintMapGeography(ctx, w, theme, geo) {
  const mapBox = { x: 112, y: 186, w: w - 224, h: 430 };
  if (theme.mode === 'country' && theme.countryId && geo?.byId?.has(theme.countryId)) {
    const feat = geo.byId.get(theme.countryId);
    const project = createProjector(computeGeoBounds([feat]), mapBox);
    ctx.save();
    ctx.translate(6, 8);
    traceFeaturePath(ctx, feat, project);
    ctx.fillStyle = 'rgba(20, 48, 39, 0.14)';
    ctx.fill();
    ctx.restore();

    traceFeaturePath(ctx, feat, project);
    ctx.fillStyle = theme.isConquered ? '#c78826' : '#2f765a';
    ctx.fill();
    ctx.strokeStyle = '#143328';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    const fact = ASIA_FACTS[theme.countryId];
    if (fact?.capital) {
      ctx.fillStyle = '#142a22';
      ctx.font = '700 22px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`★ ${fact.capital} · ${theme.region || 'Asia'}`, w * 0.5, 650);
      ctx.textAlign = 'left';
    }
    return;
  }
  if (!geo?.features?.length) return;
  const project = createProjector({ minLon: 25, maxLon: 149, minLat: -11, maxLat: 56 }, mapBox);
  const visitedSet = new Set(theme.visitedIds || []);
  const conqueredSet = new Set(theme.conqueredIds || []);
  for (const feat of geo.features) {
    const id = feat.properties?.id;
    traceFeaturePath(ctx, feat, project);
    ctx.fillStyle = conqueredSet.has(id) ? '#d9982c' : (visitedSet.has(id) ? '#2f7a5d' : '#c7d3c2');
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 46, 36, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

function paintMapSheet(ctx, w, h, theme, geo) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#f5eedc');
  grad.addColorStop(0.5, '#efe5cc');
  grad.addColorStop(1, '#e6d8b9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(130, 96, 46, 0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo((w / 6) * i, 40); ctx.lineTo((w / 6) * i, h - 40);
    ctx.moveTo(40, (h / 6) * i); ctx.lineTo(w - 40, (h / 6) * i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(138, 98, 42, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, w - 56, h - 56);
  ctx.strokeStyle = 'rgba(138, 98, 42, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 40, w - 80, h - 80);

  const foldGrad = ctx.createLinearGradient(w * 0.46, 0, w * 0.54, 0);
  foldGrad.addColorStop(0, 'rgba(72, 50, 26, 0)');
  foldGrad.addColorStop(0.5, 'rgba(72, 50, 26, 0.09)');
  foldGrad.addColorStop(1, 'rgba(72, 50, 26, 0)');
  ctx.fillStyle = foldGrad;
  ctx.fillRect(w * 0.46, 0, w * 0.08, h);

  const isEn = isEnLocale();
  ctx.fillStyle = '#183329';
  ctx.font = '400 66px "Instrument Serif", Georgia, serif';
  ctx.fillText(
    theme.mode === 'country'
      ? (isEn ? 'Mission Map' : 'Peta misi')
      : (isEn ? 'Asia Map' : 'Peta Asia'),
    72,
    118,
  );

  ctx.fillStyle = '#8a5514';
  ctx.font = '700 22px "DM Sans", sans-serif';
  const subtitle = theme.mode === 'country' && theme.countryName
    ? `${isEn ? 'EXPEDITION' : 'EKSPEDISI'} ${trDesk(theme.countryName).toUpperCase()} · ${theme.countryId}`
    : (isEn
      ? `TRAIL ${theme.visitedCount || 0}/48 COUNTRIES · ${theme.conqueredCount || 0} MASTERED`
      : `JEJAK ${theme.visitedCount || 0}/48 NEGARA · ${theme.conqueredCount || 0} DITAKLUKKAN`);
  ctx.fillText(subtitle, 74, 156);

  drawCompassEmblem(ctx, w - 122, 122, 54, '#516c60', '#c48324');
  paintMapGeography(ctx, w, theme, geo);

  const pins = [
    { x: 168, y: 707, label: isEn ? '01 EXPLORE' : '01 KENALI' },
    { x: 512, y: 741, label: isEn ? '02 GREETINGS' : '02 UJI SAPAAN' },
    { x: 829, y: 573, label: isEn ? '03 STAMP' : '03 CAP PASPOR' },
  ];
  ctx.save();
  ctx.strokeStyle = '#b97b22';
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(pins[0].x, pins[0].y);
  ctx.quadraticCurveTo(340, 790, pins[1].x, pins[1].y);
  ctx.quadraticCurveTo(695, 705, pins[2].x, pins[2].y);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  for (const pin of pins) {
    ctx.fillStyle = 'rgba(185, 123, 34, 0.22)';
    ctx.beginPath();
    ctx.arc(pin.x, pin.y, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6f420e';
    ctx.font = '700 22px "DM Sans", sans-serif';
    ctx.fillText(pin.label, pin.x, pin.y + 56);
  }
  ctx.textAlign = 'left';
}

function paintPassportCover(ctx, w, h, theme) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#16382c');
  grad.addColorStop(0.55, '#112c22');
  grad.addColorStop(1, '#0b1e17');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#d9b161';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.strokeStyle = 'rgba(217, 177, 97, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(50, 50, w - 100, h - 100);

  const isEn = isEnLocale();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#efd08a';
  ctx.font = '700 56px "Instrument Serif", Georgia, serif';
  ctx.fillText(isEn ? 'PASSPORT' : 'PASPOR', w * 0.5, 168);

  ctx.fillStyle = '#c9a65d';
  ctx.font = '700 22px "DM Sans", sans-serif';
  ctx.fillText('S A P A   A S I A', w * 0.5, 208);

  drawCompassEmblem(ctx, w * 0.5, 420, 126, '#d9b161', '#f2cc7c');

  ctx.fillStyle = '#faf0d6';
  const focusTitle = theme.mode === 'country' && theme.countryName
    ? trDesk(theme.countryName).toUpperCase()
    : (theme.explorerName || (isEn ? 'ASIA EXPLORER' : 'PENJELAJAH ASIA')).toUpperCase();
  drawFittedText(ctx, focusTitle, {
    x: w * 0.5, y: 604, maxWidth: w - 130, baseSize: 36, fontFamily: '"DM Sans", sans-serif', weight: '700',
  });

  ctx.fillStyle = '#d7b56b';
  ctx.font = '600 21px "DM Sans", sans-serif';
  const badgeLine = theme.mode === 'country' && theme.countryId
    ? `${theme.countryId} · ${theme.isStamped ? (isEn ? 'OFFICIAL STAMP RECORDED' : 'CAP RESMI TERCATAT') : (isEn ? 'READY TO STAMP ON DESK' : 'SIAP DICAP DI MEJA')}`
    : (isEn
      ? `${theme.totalStamps || 0} STAMPS · ${theme.visitedCount || 0}/48 COUNTRIES`
      : `${theme.totalStamps || 0} CAP · ${theme.visitedCount || 0}/48 NEGARA`);
  ctx.fillText(badgeLine, w * 0.5, 646);

  ctx.fillStyle = 'rgba(239, 208, 138, 0.72)';
  ctx.font = '700 18px "DM Sans", sans-serif';
  ctx.fillText(isEn ? 'RECORD YOUR TRAIL · 48 COUNTRIES' : 'CATAT JEJAKMU · 48 NEGARA', w * 0.5, h - 72);

  if (theme.isStamped) {
    ctx.save();
    ctx.translate(w * 0.72, 744);
    ctx.rotate(-0.22);
    ctx.strokeStyle = '#f2bd6b';
    ctx.fillStyle = 'rgba(242, 189, 107, 0.16)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.font = '800 17px "DM Sans", sans-serif';
    ctx.fillText(isEn ? 'STAMPED' : 'TERCAP', 0, -4);
    ctx.font = '700 21px "DM Sans", sans-serif';
    ctx.fillText(theme.countryId || 'ASIA', 0, 20);
    ctx.restore();
  }
  ctx.textAlign = 'left';
}

function computeIdsKey(list) {
  if (!Array.isArray(list) || !list.length) return '';
  return [...new Set(list)].sort().join(',');
}

function computeThemeKey(theme, geoLoaded) {
  const phrase = theme.phrase || {};
  const stages = Array.isArray(theme.countryStages) ? theme.countryStages.map(s => (s?.done ? '1' : '0')).join('') : '';
  const rows = Array.isArray(theme.regionRows) ? theme.regionRows.map(r => `${r.done}/${r.total}`).join(',') : '';
  const phrases = Array.isArray(theme.phrases) ? theme.phrases.map(p => `${p.countryName}|${p.script}|${p.reading}`).join(';') : '';
  return [
    getLocale(),
    geoLoaded ? 'g1' : 'g0',
    theme.mode || '',
    theme.countryId || '',
    theme.countryName || '',
    theme.region || '',
    theme.explorerName || '',
    theme.visitedCount || 0,
    theme.conqueredCount || 0,
    theme.totalStamps || 0,
    theme.isStamped ? '1' : '0',
    theme.isConquered ? '1' : '0',
    theme.latestNote || '',
    phrase.language || '',
    phrase.script || '',
    phrase.reading || '',
    phrase.meaning || '',
    stages,
    rows,
    phrases,
    computeIdsKey(theme.visitedIds),
    computeIdsKey(theme.conqueredIds),
  ].join('\u001f');
}

export function createDynamicDeskTextures(three, renderer, model, onRepaint = null) {
  const { CanvasTexture, SRGBColorSpace } = three;
  const maxAniso = Math.min(4, renderer.capabilities?.getMaxAnisotropy?.() || 4);

  const slots = [
    { name: 'left-page', w: 512, h: 960, paint: paintLeftPage },
    { name: 'right-page', w: 512, h: 960, paint: paintRightPage },
    { name: 'map-sheet', w: 1024, h: 1024, paint: paintMapSheet },
    { name: 'passport-cover-print', w: 640, h: 920, paint: paintPassportCover },
  ];

  const targets = new Map();
  let lastTheme = null;
  let lastThemeKey = '';
  let geoData = { features: [], byId: new Map() };
  let geoLoaded = false;
  let asiaMapCacheKey = '';
  let asiaMapCacheCanvas = null;
  const countryMapCache = new Map();
  let disposed = false;

  for (const slot of slots) {
    const mesh = model.getObjectByName(slot.name);
    if (!mesh?.material) continue;
    const canvas = document.createElement('canvas');
    canvas.width = slot.w;
    canvas.height = slot.h;
    const ctx = canvas.getContext('2d');
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = maxAniso;
    texture.flipY = true;
    targets.set(slot.name, { mesh, canvas, ctx, texture, slot, bound: false });
  }

  function paintCachedMapSheet(ctx, w, h, theme) {
    if (theme.mode === 'country' && theme.countryId) {
      const cKey = [
        getLocale(),
        geoLoaded ? 'g1' : 'g0',
        theme.countryId,
        theme.countryName || '',
        theme.region || '',
        theme.isConquered ? '1' : '0',
      ].join('|');
      let cached = countryMapCache.get(cKey);
      if (cached) {
        countryMapCache.delete(cKey);
        countryMapCache.set(cKey, cached);
        ctx.drawImage(cached, 0, 0);
        return;
      }
      cached = document.createElement('canvas');
      cached.width = w;
      cached.height = h;
      const cctx = cached.getContext('2d');
      paintMapSheet(cctx, w, h, theme, geoData);
      countryMapCache.set(cKey, cached);
      if (countryMapCache.size > 8) {
        const oldestKey = countryMapCache.keys().next().value;
        countryMapCache.delete(oldestKey);
      }
      ctx.drawImage(cached, 0, 0);
      return;
    }
    const key = [
      getLocale(),
      geoLoaded ? 'g1' : 'g0',
      theme.visitedCount || 0,
      theme.conqueredCount || 0,
      computeIdsKey(theme.visitedIds),
      computeIdsKey(theme.conqueredIds),
    ].join('|');
    if (!asiaMapCacheCanvas || asiaMapCacheKey !== key) {
      if (!asiaMapCacheCanvas) {
        asiaMapCacheCanvas = document.createElement('canvas');
        asiaMapCacheCanvas.width = w;
        asiaMapCacheCanvas.height = h;
      }
      const cctx = asiaMapCacheCanvas.getContext('2d');
      cctx.clearRect(0, 0, w, h);
      paintMapSheet(cctx, w, h, theme, geoData);
      asiaMapCacheKey = key;
    }
    ctx.drawImage(asiaMapCacheCanvas, 0, 0);
  }

  function applyTheme(theme, { force = false } = {}) {
    if (disposed || !theme) return false;
    const key = computeThemeKey(theme, geoLoaded);
    if (!force && key === lastThemeKey) return false;
    lastTheme = theme;
    lastThemeKey = key;
    for (const entry of targets.values()) {
      entry.ctx.clearRect(0, 0, entry.slot.w, entry.slot.h);
      if (entry.slot.name === 'map-sheet') paintCachedMapSheet(entry.ctx, entry.slot.w, entry.slot.h, theme);
      else entry.slot.paint(entry.ctx, entry.slot.w, entry.slot.h, theme, geoData);
      entry.texture.needsUpdate = true;
      if (!entry.bound) {
        if (entry.mesh.material.map && entry.mesh.material.map !== entry.texture) {
          entry.mesh.material.map.dispose();
        }
        entry.mesh.material.map = entry.texture;
        entry.mesh.material.needsUpdate = true;
        entry.bound = true;
      }
    }
    return true;
  }

  void loadAsiaGeoFeatures().then(loaded => {
    if (disposed) return;
    geoData = loaded;
    geoLoaded = Boolean(loaded?.features?.length);
    asiaMapCacheKey = '';
    countryMapCache.clear();
    if (lastTheme) {
      applyTheme(lastTheme, { force: true });
      onRepaint?.();
    }
  });

  const unsubLocale = onLocaleChange(() => {
    if (disposed || !lastTheme) return;
    asiaMapCacheKey = '';
    countryMapCache.clear();
    applyTheme(lastTheme, { force: true });
    onRepaint?.();
  });

  return {
    applyTheme,
    dispose() {
      disposed = true;
      unsubLocale();
      asiaMapCacheCanvas = null;
      asiaMapCacheKey = '';
      countryMapCache.clear();
      for (const entry of targets.values()) entry.texture.dispose();
      targets.clear();
    },
  };
}
