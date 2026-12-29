export const ACHIEVEMENT_DEFS = Object.freeze([
  { id: 'first-step', stage: '01 Atlas', title: 'Langkah Pertama', desc: 'Buka 1 negara di Atlas Asia', check: m => m.exploredCount >= 1 },
  { id: 'five-regions', stage: '01 Atlas', title: 'Penjelajah 5 Kawasan', desc: 'Kunjungi negara di 5 kawasan Asia', check: m => m.regionsExplored >= 5 },
  { id: 'first-topic', stage: '02 Bahasa', title: 'Poliglot Pemula', desc: 'Tuntaskan 1 topik di Ruang Bahasa', check: m => m.completedTopics >= 1 },
  { id: 'polyglot-asia', stage: '02 Bahasa', title: 'Duta Bahasa Asia', desc: 'Tuntaskan minimal 6 topik bahasa', check: m => m.completedTopics >= 6 },
  { id: 'srs-keeper', stage: '02 Bahasa', title: 'Penjaga Memori SRS', desc: 'Lakukan minimal 5 ulasan Dek Hafalan', check: m => m.srsReviews >= 5 },
  { id: 'first-conquer', stage: '03 Quest', title: 'Penakluk Perdana', desc: 'Selesaikan 10 pos & cap paspor 1 negara', check: m => m.questConqueredCount >= 1 },
  { id: 'five-conquer', stage: '03 Quest', title: 'Kolektor 5 Negara', desc: 'Taklukkan 5 negara di Quest 10-Pos', check: m => m.questConqueredCount >= 5 },
  { id: 'daily-scout', stage: '03 Quest', title: 'Runtutan Aktif', desc: 'Catat runtutan belajar minimal 1 hari', check: m => m.streak >= 1 },
  { id: 'island-lantern', stage: '04 Pulau 3D', title: 'Penjaga Lentera Pulau', desc: 'Nyalakan minimal 1 lentera Pulau 3D', check: m => m.litLanterns >= 1 },
  { id: 'island-artisan', stage: '04 Pulau 3D', title: 'Koki & Saudagar Festival', desc: 'Selesaikan Kedai Ramen atau Kios Suvenir', check: m => m.minigameMedals >= 1 },
  { id: 'island-explorer', stage: '04 Pulau 3D', title: 'Pemburu Artefak Pulau', desc: 'Temukan minimal 1 artefak Pulau 3D', check: m => m.foundArtifacts >= 1 },
  { id: 'desk-archivist', stage: '05 Meja 3D', title: 'Arsiparis Meja 3D', desc: 'Kumpulkan minimal 1 stempel Meja 3D', check: m => m.totalStamps >= 1 },
]);

export function evaluateAchievements(metrics = {}) {
  const m = {
    exploredCount: Number(metrics.exploredCount) || 0,
    regionsExplored: Number(metrics.regionsExplored) || 0,
    completedTopics: Number(metrics.completedTopics) || 0,
    srsReviews: Number(metrics.srsReviews) || 0,
    questConqueredCount: Number(metrics.questConqueredCount) || 0,
    streak: Number(metrics.streak) || 0,
    litLanterns: Number(metrics.litLanterns) || 0,
    minigameMedals: Number(metrics.minigameMedals) || 0,
    foundArtifacts: Number(metrics.foundArtifacts) || 0,
    totalStamps: Number(metrics.totalStamps) || 0,
  };
  const items = ACHIEVEMENT_DEFS.map(def => ({
    id: def.id,
    stage: def.stage,
    title: def.title,
    desc: def.desc,
    unlocked: Boolean(def.check(m)),
  }));
  return {
    items,
    unlockedCount: items.filter(i => i.unlocked).length,
    totalCount: items.length,
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCompassWatermark(ctx, cx, cy, radius) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(235, 173, 87, 0.14)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * radius * (i % 2 === 0 ? 1 : 0.65), Math.sin(angle) * radius * (i % 2 === 0 ? 1 : 0.65));
    ctx.stroke();
  }
  ctx.restore();
}

function drawTelemetryCards(ctx, stats) {
  const cols = [
    { label: 'ATLAS ASIA', value: `${stats.exploredCount}/48`, sub: 'negara dijelajahi' },
    { label: 'RUANG BAHASA', value: `${stats.completedTopics}/${stats.totalTopics}`, sub: `${stats.srsReviews} ulasan SRS` },
    { label: 'QUEST 10-POS', value: `${stats.questConqueredCount}/48`, sub: 'negara ditaklukkan' },
    { label: 'PULAU FESTIVAL', value: `${stats.litLanterns}/10`, sub: `${stats.foundArtifacts}/10 artefak` },
    { label: 'LENCANA', value: `${stats.unlockedBadges}/${stats.totalBadges}`, sub: `${stats.streak} hari beruntun` },
  ];
  const cardW = 204;
  const gap = 16;
  const startX = 56;
  const y = 326;

  cols.forEach((col, i) => {
    const x = startX + i * (cardW + gap);
    drawRoundedRect(ctx, x, y, cardW, 118, 16);
    ctx.fillStyle = '#faf4e6';
    ctx.fill();
    ctx.strokeStyle = 'rgba(18, 39, 32, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#8b5e1b';
    ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(col.label, x + 18, y + 32);

    ctx.fillStyle = '#122720';
    ctx.font = '700 32px Georgia, "Times New Roman", serif';
    ctx.fillText(col.value, x + 18, y + 74);

    ctx.fillStyle = '#4e635b';
    ctx.font = '500 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(col.sub, x + 18, y + 100);
  });
}

function drawStampMedallions(ctx, stampedIds) {
  const y = 514;
  ctx.fillStyle = '#7d561b';
  ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('KOLEKSI STEMPEL NEGARA ASIA', 56, 488);

  if (!stampedIds.length) {
    drawRoundedRect(ctx, 56, y, 1088, 134, 16);
    ctx.fillStyle = 'rgba(18, 39, 32, 0.04)';
    ctx.fill();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(18, 39, 32, 0.22)';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#4e635b';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Selesaikan Quest 10-Pos, Ruang Bahasa, atau Meja 3D untuk mencetak stempel negaramu.', 92, y + 74);
    return;
  }

  const shown = stampedIds.slice(0, 10);
  shown.forEach((iso, idx) => {
    const cx = 104 + idx * 108;
    const cy = y + 66;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((idx % 2 === 0 ? -1 : 1) * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#122720';
    ctx.fill();
    ctx.strokeStyle = '#ebad57';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 35, 0, Math.PI * 2);
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ebad57';
    ctx.textAlign = 'center';
    ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('TERCAP', 0, -10);
    ctx.fillStyle = '#fbf6ea';
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText(iso, 0, 12);
    ctx.restore();
  });
}

export function renderPassportCardCanvas(data = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#f5eee0';
  ctx.fillRect(0, 0, 1200, 760);

  drawRoundedRect(ctx, 24, 24, 1152, 712, 28);
  ctx.fillStyle = '#fbf6ea';
  ctx.fill();
  ctx.strokeStyle = '#c8b38a';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  drawRoundedRect(ctx, 24, 24, 1152, 266, 28);
  ctx.fillStyle = '#122720';
  ctx.fill();
  drawCompassWatermark(ctx, 1020, 152, 126);

  ctx.fillStyle = '#ebad57';
  ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('PASPOR EKSPEDISI DIGITAL · SAPA ASIA', 56, 76);

  ctx.fillStyle = '#fbf6ea';
  ctx.font = '700 48px Georgia, "Times New Roman", serif';
  ctx.fillText(String(data.displayName || 'Penjelajah Asia').slice(0, 28), 56, 140);

  ctx.fillStyle = '#b9d4c7';
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Lv. ${data.level || 1} · ${data.levelName || 'Perintis Asia'}  |  ${data.totalXp || 0} Total XP`, 56, 182);

  const dateText = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  ctx.fillStyle = 'rgba(235, 173, 87, 0.92)';
  ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Diterbitkan ${dateText} · 48 Negara · 5 Kawasan Asia`, 56, 246);

  drawTelemetryCards(ctx, {
    exploredCount: data.exploredCount || 0,
    completedTopics: data.completedTopics || 0,
    totalTopics: data.totalTopics || 36,
    srsReviews: data.srsReviews || 0,
    questConqueredCount: data.questConqueredCount || 0,
    litLanterns: data.litLanterns || 0,
    foundArtifacts: data.foundArtifacts || 0,
    unlockedBadges: data.unlockedBadges || 0,
    totalBadges: data.totalBadges || ACHIEVEMENT_DEFS.length,
    streak: data.streak || 0,
  });

  drawStampMedallions(ctx, Array.isArray(data.stampedIds) ? data.stampedIds : []);

  ctx.fillStyle = '#6c7c75';
  ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('sapa-asia · Atlas 3D · 12 Bahasa + SRS · Quest 10-Pos · Pulau Festival 3D · Meja Ekspedisi', 56, 704);
  return canvas;
}

export function downloadPassportCardPng(data = {}) {
  const canvas = renderPassportCardCanvas(data);
  const dataUrl = canvas.toDataURL('image/png');
  const slug = String(data.displayName || 'penjelajah')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'penjelajah';
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `paspor-sapa-asia-${slug}.png`;
  a.click();
  return dataUrl;
}

export function renderLanguageCertificateCanvas(data = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');

  // Outer botanical parchment field
  ctx.fillStyle = '#f6f0e1';
  ctx.fillRect(0, 0, 1200, 760);

  // Double hairline emerald & brass frame
  drawRoundedRect(ctx, 28, 28, 1144, 704, 20);
  ctx.strokeStyle = '#172e27';
  ctx.lineWidth = 4;
  ctx.stroke();

  drawRoundedRect(ctx, 44, 44, 1112, 672, 14);
  ctx.strokeStyle = '#b9893d';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  drawCompassWatermark(ctx, 1020, 165, 112);

  // Top emerald ribbon header
  drawRoundedRect(ctx, 64, 64, 1072, 104, 12);
  ctx.fillStyle = '#172e27';
  ctx.fill();

  ctx.fillStyle = '#f3c67c';
  ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SERTIFIKAT PENYELESAIAN KURSUS · SAPA ASIA', 98, 109);
  ctx.fillStyle = '#dce8e2';
  ctx.font = '500 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('3/3 Topik Tuntas · Materi, Latihan Dengar, Susun Kalimat & Simulasi Dialog', 98, 138);

  // Recipient name
  ctx.fillStyle = '#536860';
  ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('DIBERIKAN KEPADA', 98, 232);

  ctx.fillStyle = '#122922';
  ctx.font = '400 54px Georgia, "Times New Roman", serif';
  ctx.fillText(String(data.displayName || 'Penjelajah Asia').slice(0, 30), 98, 294);

  // Divider line
  ctx.strokeStyle = 'rgba(185, 137, 61, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(98, 322);
  ctx.lineTo(740, 322);
  ctx.stroke();

  // Course achievement
  ctx.fillStyle = '#384e46';
  ctx.font = '500 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Atas keberhasilannya menuntaskan seluruh topik percakapan & etika lokal:', 98, 368);

  ctx.fillStyle = '#824b0e';
  ctx.font = '700 42px Georgia, "Times New Roman", serif';
  ctx.fillText(String(data.languageName || 'Bahasa Asia'), 98, 428);

  ctx.fillStyle = '#172e27';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${data.countryName || ''} · ${data.nativeName || ''}`.trim(), 98, 466);

  // Embossed brass seal
  ctx.save();
  ctx.translate(970, 430);
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.strokeStyle = '#824b0e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 78, 0, Math.PI * 2);
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = '#b9893d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#172e27';
  ctx.textAlign = 'center';
  ctx.font = '700 26px Georgia, "Times New Roman", serif';
  ctx.fillText(String(data.stampScript || data.countryId || 'ASIA').slice(0, 8), 0, -2);
  ctx.fillStyle = '#824b0e';
  ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('3/3 TOPIK TUNTAS', 0, 26);
  ctx.restore();

  // Footer metadata
  const dateText = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  ctx.fillStyle = '#4e635b';
  ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Diterbitkan ${dateText}`, 98, 616);
  ctx.fillStyle = '#172e27';
  ctx.font = '700 18px Georgia, "Times New Roman", serif';
  ctx.fillText('Sapa Asia · Atlas & Studio Bahasa', 98, 646);

  return canvas;
}

export function downloadLanguageCertificatePng(data = {}) {
  const canvas = renderLanguageCertificateCanvas(data);
  const dataUrl = canvas.toDataURL('image/png');
  const slug = String(data.countryId || data.languageName || 'bahasa')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'bahasa';
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `sertifikat-${slug}-sapa-asia.png`;
  a.click();
  return dataUrl;
}
