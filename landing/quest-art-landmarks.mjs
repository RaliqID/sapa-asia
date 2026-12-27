// Fine-Line Editorial 2D Cultural Architecture & Landscape Engravings (Ligne Claire / Woodblock Atlas)
// Pure HiDPI Canvas2D vector illustrations with multi-layered architectural detail, fine ink nibs (0.75-1.15px),
// subtle shading, terrain hachures, and zero cartoon clip-art stiffness.

function drawGroundIntegration(ctx, rx, ink, dark, y = 16) {
  ctx.save();
  ctx.fillStyle = dark ? 'rgba(4, 14, 10, 0.30)' : 'rgba(42, 54, 42, 0.11)';
  ctx.beginPath();
  ctx.ellipse(0, y, rx, Math.max(4.5, rx * 0.19), 0, 0, Math.PI * 2);
  ctx.fill();

  // Delicate cartographic ground hachure strokes integrating the monument onto the map paper
  ctx.strokeStyle = ink;
  ctx.globalAlpha = dark ? 0.28 : 0.30;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.92, y + 1);
  ctx.lineTo(rx * 0.92, y + 1);
  ctx.moveTo(-rx * 0.62, y + 4.2);
  ctx.lineTo(rx * 0.56, y + 4.2);
  ctx.stroke();
  ctx.restore();
}

function drawMiniCypress(ctx, x, y, h, foliage, ink) {
  ctx.save();
  ctx.fillStyle = foliage;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.bezierCurveTo(x + h * 0.22, y - h * 0.62, x + h * 0.20, y - h * 0.18, x + h * 0.08, y - 3);
  ctx.lineTo(x - h * 0.08, y - 3);
  ctx.bezierCurveTo(x - h * 0.20, y - h * 0.18, x - h * 0.22, y - h * 0.62, x, y - h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - 3);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.restore();
}

function drawMiniPineBough(ctx, x, y, s, foliage, ink) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-1.5, -6, 1, -11);
  ctx.stroke();
  ctx.fillStyle = foliage;
  for (const [cx, cy, rx, ry] of [[-5, -9, 5.5, 2.8], [5, -10.5, 5, 2.6], [0, -13.5, 6.2, 3.1]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawMiniPalm(ctx, x, y, h, lean, foliage, ink) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * 0.45, y - h * 0.55, x + lean, y - h);
  ctx.stroke();
  const tx = x + lean;
  const ty = y - h;
  ctx.fillStyle = foliage;
  ctx.lineWidth = 0.7;
  for (const a of [-2.5, -1.7, -0.8, -0.1, 0.7]) {
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + Math.cos(a) * 6.5, ty + Math.sin(a) * 3.5 - 2.2, tx + Math.cos(a) * 10.5, ty + Math.sin(a) * 7 + 1.5);
    ctx.quadraticCurveTo(tx + Math.cos(a) * 5, ty + Math.sin(a) * 3.5, tx, ty);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCulturalLandmark(ctx, kind, cx, cy, scale, pal, dark, label = '') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale * 1.12, scale * 1.12);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const ink = dark ? 'rgba(222, 234, 226, 0.80)' : 'rgba(34, 48, 52, 0.84)';
  const inkSoft = dark ? 'rgba(182, 212, 200, 0.42)' : 'rgba(38, 54, 58, 0.36)';
  const paper = dark ? '#273f38' : '#fcf8ec';
  const warmStone = dark ? '#4d5d50' : '#eadcc0';
  const stoneMid = dark ? '#3c4c42' : '#d8c59e';
  const stoneDeep = dark ? '#2a3832' : '#baa37a';
  const roofDark = dark ? '#2d464d' : '#354b54';
  const roofMid = dark ? '#3e5d64' : '#4a6570';
  const snow = dark ? '#d2e4de' : '#fdfbf5';
  const gold = dark ? '#e5b75a' : '#c68a27';

  // =========================================================================
  // 1. JAPAN (UKIYO-E WOODBLOCK ARCHITECTURAL ENGRAVINGS)
  // =========================================================================
  if (kind === 'torii') {
    // Grand Itsukushima / Fushimi Vermilion Torii with nemaki stone bases, curved kasagi & pine framing
    drawGroundIntegration(ctx, 34, ink, dark, 16);
    drawMiniPineBough(ctx, -27, 16, 0.85, pal.foliage, ink);
    drawMiniPineBough(ctx, 27, 16, 0.78, pal.foliage, ink);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.95;
    // Stone nemaki bases
    ctx.fillStyle = roofDark;
    ctx.beginPath();
    ctx.roundRect(-18.5, 9, 7, 7, 1.5);
    ctx.roundRect(11.5, 9, 7, 7, 1.5);
    ctx.fill();
    ctx.stroke();

    // Slightly inward-tapering vermilion pillars
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(-17.2, 9); ctx.lineTo(-15.5, -20); ctx.lineTo(-11.3, -20); ctx.lineTo(-12.8, 9); ctx.closePath();
    ctx.moveTo(12.8, 9); ctx.lineTo(11.3, -20); ctx.lineTo(15.5, -20); ctx.lineTo(17.2, 9); ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle right-side cylindrical shading on pillars
    ctx.fillStyle = 'rgba(20, 14, 12, 0.16)';
    ctx.fillRect(-13.4, -19, 1.6, 27);
    ctx.fillRect(14.0, -19, 1.6, 27);

    // Lower tie beam (nuki) with wooden wedge blocks (kusabi)
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.rect(-23, -12.5, 46, 3.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = roofDark;
    ctx.fillRect(-17.5, -13.5, 5.8, 1.4);
    ctx.fillRect(11.7, -13.5, 5.8, 1.4);

    // Upper curved shimaki + kasagi roof lintel
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(-30, -25.5);
    ctx.quadraticCurveTo(0, -18.5, 30, -25.5);
    ctx.lineTo(27.5, -18.8);
    ctx.quadraticCurveTo(0, -13.5, -27.5, -18.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark slate kasagi cap beam
    ctx.fillStyle = roofDark;
    ctx.beginPath();
    ctx.moveTo(-31.5, -27.5);
    ctx.quadraticCurveTo(0, -20.2, 31.5, -27.5);
    ctx.lineTo(30, -24.5);
    ctx.quadraticCurveTo(0, -17.8, -30, -24.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central gold-rimmed gakuzuka nameplate tablet
    ctx.fillStyle = roofDark;
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.0;
    ctx.fillRect(-3.6, -18.5, 7.2, 8.8);
    ctx.strokeRect(-3.6, -18.5, 7.2, 8.8);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, -16.8); ctx.lineTo(0, -11.4);
    ctx.stroke();
  } else if (kind === 'fuji') {
    // Hokusai-Inspired Sweeping Mount Fuji Woodblock Engraving with Kasumi Mist & Sun Disc
    ctx.fillStyle = pal.accent;
    ctx.globalAlpha = dark ? 0.86 : 0.90;
    ctx.beginPath();
    ctx.arc(24, -27, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Wide sweeping concave mountain silhouette
    const fujiGrad = ctx.createLinearGradient(0, -28, 0, 15);
    fujiGrad.addColorStop(0, dark ? '#386882' : '#2a5875');
    fujiGrad.addColorStop(0.65, dark ? '#254a5c' : '#4a7a92');
    fujiGrad.addColorStop(1, dark ? '#1d3c47' : '#85a9b5');
    ctx.fillStyle = fujiGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-54, 15);
    ctx.bezierCurveTo(-30, 6, -15, -8, -8, -26);
    ctx.lineTo(-2.5, -24.8);
    ctx.lineTo(3, -25.4);
    ctx.lineTo(8, -26);
    ctx.bezierCurveTo(15, -8, 30, 6, 54, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sculpted glacier snow cap with woodblock snow fingers
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.moveTo(-8, -26);
    ctx.lineTo(-2.5, -24.8);
    ctx.lineTo(3, -25.4);
    ctx.lineTo(8, -26);
    ctx.lineTo(18, -7);
    ctx.lineTo(12, -11);
    ctx.lineTo(8, -3.5);
    ctx.lineTo(2, -10.5);
    ctx.lineTo(-3, -4);
    ctx.lineTo(-8.5, -11.5);
    ctx.lineTo(-14, -5.5);
    ctx.lineTo(-17.5, -8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fine woodblock vertical ravine shading lines on right slope
    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(8, -14); ctx.quadraticCurveTo(16, -2, 28, 11);
    ctx.moveTo(14, -7); ctx.quadraticCurveTo(24, 3, 39, 13);
    ctx.moveTo(-6, -12); ctx.quadraticCurveTo(-14, 0, -26, 12);
    ctx.stroke();

    // Delicate Ukiyo-e kasumi horizontal mist bands wrapping the foothills
    ctx.fillStyle = dark ? 'rgba(174, 212, 218, 0.20)' : 'rgba(252, 248, 236, 0.76)';
    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.65;
    for (const [mx, my, mw, mh] of [[-42, 7, 34, 4.5], [14, 10, 36, 4.2]]) {
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, mh, 2.2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'pagoda') {
    // 5-Tier Kyoto / Nara Gojunoto Wooden Pagoda with Sorin Spire & Bracketed Eaves
    drawGroundIntegration(ctx, 28, ink, dark, 17);
    drawMiniPineBough(ctx, -23, 17, 0.72, pal.foliage, ink);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    // Stone terrace plinth
    ctx.fillStyle = stoneMid;
    ctx.fillRect(-18, 12.5, 36, 4.5);
    ctx.strokeRect(-18, 12.5, 36, 4.5);

    // Finely ringed bronze sorin spire
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, -45); ctx.lineTo(0, -30);
    ctx.stroke();
    ctx.lineWidth = 0.85;
    for (let ry = -41; ry <= -33; ry += 2.6) {
      ctx.beginPath(); ctx.moveTo(-2.4, ry); ctx.lineTo(2.4, ry); ctx.stroke();
    }

    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.85;
    const tiers = [
      { y: -27, roofW: 12.5, bodyW: 7.5, h: 5.5 },
      { y: -19, roofW: 15.5, bodyW: 9.8, h: 6.2 },
      { y: -10.5, roofW: 18.8, bodyW: 12.2, h: 6.8 },
      { y: -1.5, roofW: 22.0, bodyW: 14.8, h: 7.2 },
      { y: 7.5, roofW: 25.5, bodyW: 17.5, h: 5.2 },
    ];
    for (const t of tiers) {
      // Red/cream timber wall + tiny vertical lattice columns
      ctx.fillStyle = paper;
      ctx.fillRect(-t.bodyW / 2, t.y, t.bodyW, t.h);
      ctx.strokeRect(-t.bodyW / 2, t.y, t.bodyW, t.h);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(-t.bodyW / 2, t.y, t.bodyW, 2.0);
      // Curved slate-tiled eave with upturned corners
      ctx.fillStyle = roofDark;
      ctx.beginPath();
      ctx.moveTo(-t.roofW, t.y + 0.5);
      ctx.quadraticCurveTo(-t.roofW * 0.45, t.y - 1.2, 0, t.y - 4.8);
      ctx.quadraticCurveTo(t.roofW * 0.45, t.y - 1.2, t.roofW, t.y + 0.5);
      ctx.lineTo(t.roofW - 3.2, t.y + 2.6);
      ctx.quadraticCurveTo(0, t.y - 0.5, -(t.roofW - 3.2), t.y + 2.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'castle') {
    // Himeji-Style Japanese Castle Keep (Tenshukaku) on Battered Ishigaki Stone Base
    drawGroundIntegration(ctx, 38, ink, dark, 17);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;

    // Battered curved stone foundation (ishigaki) with masonry courses
    ctx.fillStyle = stoneMid;
    ctx.beginPath();
    ctx.moveTo(-31, 17);
    ctx.quadraticCurveTo(-24, 9, -22, 3);
    ctx.lineTo(22, 3);
    ctx.quadraticCurveTo(24, 9, 31, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-26, 12); ctx.lineTo(26, 12);
    ctx.moveTo(-23.5, 7.5); ctx.lineTo(23.5, 7.5);
    ctx.moveTo(-12, 3); ctx.lineTo(-14, 17);
    ctx.moveTo(0, 3); ctx.lineTo(0, 17);
    ctx.moveTo(12, 3); ctx.lineTo(14, 17);
    ctx.stroke();

    // Multi-tiered white plaster keep with dark tiled gables
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    const levels = [
      { y: -5, w: 34, h: 8.5, roofW: 42 },
      { y: -15, w: 24, h: 9.5, roofW: 32 },
      { y: -25, w: 15, h: 9.5, roofW: 23 },
    ];
    for (const lv of levels) {
      ctx.fillStyle = snow;
      ctx.fillRect(-lv.w / 2, lv.y, lv.w, lv.h);
      ctx.strokeRect(-lv.w / 2, lv.y, lv.w, lv.h);
      // Dark window lattice slits
      ctx.fillStyle = roofDark;
      ctx.fillRect(-lv.w * 0.28, lv.y + 3, lv.w * 0.56, 2.2);
      // Sweeping roof eave
      ctx.fillStyle = roofMid;
      ctx.beginPath();
      ctx.moveTo(-lv.roofW / 2, lv.y + 1);
      ctx.quadraticCurveTo(0, lv.y - 6.5, lv.roofW / 2, lv.y + 1);
      ctx.lineTo(lv.roofW / 2 - 4, lv.y + 3);
      ctx.quadraticCurveTo(0, lv.y - 2, -(lv.roofW / 2 - 4), lv.y + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Central triangular chidori-hafu gable + golden shachihoko finials
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.moveTo(-9, -6); ctx.lineTo(0, -14.5); ctx.lineTo(9, -6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7.5, -28.5); ctx.lineTo(-7.5, -32);
    ctx.moveTo(7.5, -28.5); ctx.lineTo(7.5, -32);
    ctx.stroke();
    // Delicate sakura blossom cloud framing left corner
    ctx.fillStyle = pal.blossom;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.75;
    for (const [bx, by, r] of [[-26, 4, 5.5], [-21, 1, 4.8], [-30, 8, 4.5]]) {
      ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (kind === 'zenbridge') {
    // Arched Vermilion Japanese Taiko-Bashi Drum Bridge over Ripple Lines
    drawGroundIntegration(ctx, 32, ink, dark, 15);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    // Wooden arch deck
    ctx.fillStyle = warmStone;
    ctx.beginPath();
    ctx.moveTo(-28, 13);
    ctx.quadraticCurveTo(0, -8, 28, 13);
    ctx.lineTo(24, 15);
    ctx.quadraticCurveTo(0, -2, -24, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Vermilion balustrade rail + giboshi brass finials
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-26, 7);
    ctx.quadraticCurveTo(0, -14, 26, 7);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.8;
    for (const px of [-24, -12, 0, 12, 24]) {
      const py = 7 - (1 - (px / 26) ** 2) * 10.5;
      ctx.beginPath();
      ctx.moveTo(px, py); ctx.lineTo(px, py + 6.5);
      ctx.stroke();
      ctx.fillStyle = gold;
      ctx.beginPath(); ctx.arc(px, py - 1, 1.5, 0, Math.PI * 2); ctx.fill();
    }
    drawMiniPineBough(ctx, 29, 14, 0.72, pal.foliage, ink);
  }

  // =========================================================================
  // 2. SILK ROAD / AFGHANISTAN / CENTRAL ASIA / MUGHAL / MIDDLE EAST
  // =========================================================================
  else if (kind === 'iwan') {
    // Monumental Herat / Samarkand Blue-Tiled Pishtaq Iwan & Ribbed Melon Dome + Twin Minarets
    drawGroundIntegration(ctx, 40, ink, dark, 17);
    drawMiniCypress(ctx, -35, 17, 19, pal.foliage, ink);
    drawMiniCypress(ctx, 35, 17, 17, pal.foliage, ink);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;

    // Ribbed Turquoise Timurid Dome on cylindrical drum
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-12, -18, 24, 7);
    ctx.strokeRect(-12, -18, 24, 7);
    ctx.beginPath();
    ctx.moveTo(-14, -17);
    ctx.bezierCurveTo(-16, -32, -6, -37, 0, -41);
    ctx.bezierCurveTo(6, -37, 16, -32, 14, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fine vertical melon ribs + golden alam finial
    ctx.strokeStyle = dark ? 'rgba(225, 248, 252, 0.42)' : 'rgba(255, 252, 240, 0.62)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(0, -40); ctx.lineTo(0, -17);
    ctx.moveTo(-5.5, -35); ctx.quadraticCurveTo(-8.5, -26, -7.5, -17);
    ctx.moveTo(5.5, -35); ctx.quadraticCurveTo(8.5, -26, 7.5, -17);
    ctx.moveTo(-10, -30); ctx.quadraticCurveTo(-12.5, -23, -11.5, -17);
    ctx.moveTo(10, -30); ctx.quadraticCurveTo(12.5, -23, 11.5, -17);
    ctx.stroke();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, -45.5); ctx.lineTo(0, -40.5); ctx.stroke();

    // Two-story arcaded flanking wings
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    ctx.fillStyle = warmStone;
    ctx.fillRect(-30, -5, 60, 22);
    ctx.strokeRect(-30, -5, 60, 22);
    // Wing miniature arched alcoves
    ctx.fillStyle = dark ? '#183034' : '#33535e';
    for (const ax of [-24, -19.5, 19.5, 24]) {
      for (const ay of [0, 9.5]) {
        ctx.beginPath();
        ctx.arc(ax, ay, 1.8, Math.PI, 0);
        ctx.lineTo(ax + 1.8, ay + 4.5);
        ctx.lineTo(ax - 1.8, ay + 4.5);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Grand central pishtaq portal framed in mosaic lapis tile
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-16, -17, 32, 34);
    ctx.strokeRect(-16, -17, 32, 34);
    ctx.fillStyle = warmStone;
    ctx.fillRect(-12.5, -13.5, 25, 30.5);
    ctx.strokeRect(-12.5, -13.5, 25, 30.5);

    // Nested pointed Persian arch vault with muqarnas shadow
    ctx.fillStyle = dark ? '#11252b' : '#1e4252';
    ctx.beginPath();
    ctx.moveTo(-9, 17);
    ctx.lineTo(-9, 0);
    ctx.quadraticCurveTo(-9, -8.5, 0, -11.5);
    ctx.quadraticCurveTo(9, -8.5, 9, 0);
    ctx.lineTo(9, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner recessed doorway arch
    ctx.fillStyle = stoneDeep;
    ctx.beginPath();
    ctx.moveTo(-5, 17);
    ctx.lineTo(-5, 6);
    ctx.quadraticCurveTo(0, 1, 5, 6);
    ctx.lineTo(5, 17);
    ctx.closePath();
    ctx.fill();

    // Flanking slim tiled corner minarets
    for (const mx of [-31, 26]) {
      ctx.fillStyle = stoneMid;
      ctx.fillRect(mx, -21, 5, 38);
      ctx.strokeRect(mx, -21, 5, 38);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(mx, -15, 5, 3);
      ctx.fillRect(mx, -5, 5, 2.5);
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(mx + 2.5, -21, 2.8, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'minaret') {
    // UNESCO Minaret of Jam (Octagonal-to-Cylindrical Brickwork Tower with Kufic Turquoise Bands)
    drawGroundIntegration(ctx, 20, ink, dark, 17);
    drawMiniCypress(ctx, -14, 17, 15, pal.foliage, ink);
    drawMiniCypress(ctx, 14, 17, 12, pal.foliage, ink);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    // Octagonal stone podium
    ctx.fillStyle = stoneMid;
    ctx.beginPath();
    ctx.moveTo(-10, 17); ctx.lineTo(-9, 9); ctx.lineTo(9, 9); ctx.lineTo(10, 17); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Lower & upper tapering terracotta shaft
    ctx.fillStyle = pal.accent2;
    ctx.beginPath();
    ctx.moveTo(-7.2, 9); ctx.lineTo(-4.8, -22); ctx.lineTo(4.8, -22); ctx.lineTo(7.2, 9); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Right-side sun shadow on cylinder
    ctx.fillStyle = 'rgba(22, 16, 10, 0.18)';
    ctx.beginPath();
    ctx.moveTo(1.5, 9); ctx.lineTo(1.0, -22); ctx.lineTo(4.8, -22); ctx.lineTo(7.2, 9); ctx.closePath();
    ctx.fill();

    // Turquoise Kufic glazed tile bands + diamond brick relief ticks
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-6.2, -2, 12.4, 3.4);
    ctx.fillRect(-5.4, -15, 10.8, 3.0);
    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(-4, 4); ctx.lineTo(4, 4);
    ctx.moveTo(-3.5, -8); ctx.lineTo(3.5, -8);
    ctx.stroke();

    // Corbeled muqarnas gallery + lantern crown
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    ctx.fillStyle = warmStone;
    ctx.beginPath();
    ctx.moveTo(-6, -22); ctx.lineTo(-8, -25.5); ctx.lineTo(8, -25.5); ctx.lineTo(6, -22); ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = pal.accent2;
    ctx.fillRect(-3.8, -33, 7.6, 7.5);
    ctx.strokeRect(-3.8, -33, 7.6, 7.5);
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(0, -33, 4.0, Math.PI, 0);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = gold;
    ctx.beginPath(); ctx.moveTo(0, -37); ctx.lineTo(0, -41); ctx.stroke();
  } else if (kind === 'citadel') {
    // Stepped Silk Road Hill Citadel (Herat / Bam / Desert Fortress) with Rounded Bastions
    drawGroundIntegration(ctx, 38, ink, dark, 17);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;

    // Upper inner keep wall
    ctx.fillStyle = warmStone;
    ctx.fillRect(-18, -16, 36, 18);
    ctx.strokeRect(-18, -16, 36, 18);
    // Battlement merlons
    for (let mx = -17; mx <= 13; mx += 6) {
      ctx.fillRect(mx, -19.5, 3.6, 3.5);
      ctx.strokeRect(mx, -19.5, 3.6, 3.5);
    }

    // Lower curtain wall + rounded corner bastions
    ctx.fillStyle = stoneMid;
    ctx.fillRect(-29, -4, 58, 21);
    ctx.strokeRect(-29, -4, 58, 21);
    for (const bx of [-30, 22]) {
      ctx.fillStyle = warmStone;
      ctx.beginPath();
      ctx.roundRect(bx, -9, 8, 26, [3, 3, 0, 0]);
      ctx.fill(); ctx.stroke();
    }
    // Arched caravan gate + recessed shadow
    ctx.fillStyle = dark ? '#16221e' : '#433528';
    ctx.beginPath();
    ctx.moveTo(-6.5, 17); ctx.lineTo(-6.5, 5);
    ctx.quadraticCurveTo(0, -1, 6.5, 5);
    ctx.lineTo(6.5, 17); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Masonry lines
    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(-21, 3); ctx.lineTo(-10, 3);
    ctx.moveTo(10, 3); ctx.lineTo(21, 3);
    ctx.moveTo(-14, -9); ctx.lineTo(14, -9);
    ctx.stroke();
  } else if (kind === 'mughal' || kind === 'ottoman' || kind === 'archdome') {
    // Refined Taj / Ottoman / Arabian Sanctuary with Reflecting Plinth, Lotus Dome & Slender Minarets
    drawGroundIntegration(ctx, 42, ink, dark, 17);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;

    // Wide marble/stone terrace plinth
    ctx.fillStyle = stoneMid;
    ctx.fillRect(-34, 12.5, 68, 4.5);
    ctx.strokeRect(-34, 12.5, 68, 4.5);

    // 4 slender tapered minarets (outer taller, inner recessed)
    for (const [mx, mh] of [[-29, 32], [29, 32], [-21, 24], [21, 24]]) {
      ctx.fillStyle = paper;
      ctx.beginPath();
      ctx.moveTo(mx - 2.2, 12.5); ctx.lineTo(mx - 1.4, 12.5 - mh);
      ctx.lineTo(mx + 1.4, 12.5 - mh); ctx.lineTo(mx + 2.2, 12.5); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = kind === 'ottoman' ? pal.accent : gold;
      ctx.beginPath();
      ctx.moveTo(mx - 2.0, 12.5 - mh); ctx.lineTo(mx, 12.5 - mh - 6); ctx.lineTo(mx + 2.0, 12.5 - mh);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Main sanctuary facade + flanking chhatri cupolas
    ctx.fillStyle = kind === 'mughal' ? snow : warmStone;
    ctx.fillRect(-18, -7, 36, 19.5);
    ctx.strokeRect(-18, -7, 36, 19.5);
    for (const cx0 of [-12, 12]) {
      ctx.fillStyle = kind === 'ottoman' ? pal.accent : snow;
      ctx.beginPath();
      ctx.arc(cx0, -10.5, 4.5, Math.PI, 0);
      ctx.lineTo(cx0 + 4.5, -7); ctx.lineTo(cx0 - 4.5, -7); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Central grand lotus / onion dome
    ctx.fillStyle = kind === 'ottoman' ? pal.accent : snow;
    ctx.beginPath();
    ctx.moveTo(-11.5, -7);
    ctx.bezierCurveTo(-14.5, -22, -4.5, -27, 0, -33);
    ctx.bezierCurveTo(4.5, -27, 14.5, -22, 11.5, -7);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(0, -33); ctx.stroke();

    // Central tall pishtaq pointed arch
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.85;
    ctx.fillStyle = dark ? '#162b30' : '#2a4d5c';
    ctx.beginPath();
    ctx.moveTo(-6.5, 12.5); ctx.lineTo(-6.5, 1);
    ctx.quadraticCurveTo(0, -5, 6.5, 1);
    ctx.lineTo(6.5, 12.5); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (kind === 'yurt') {
    // Detailed Steppe Nomadic Yurt (Boz Uy / Ger) with Tunduk Crown & Lattice Bands
    drawGroundIntegration(ctx, 28, ink, dark, 16);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;

    // White felt dome + walls
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.moveTo(-21, 15);
    ctx.lineTo(-21, 1);
    ctx.bezierCurveTo(-20, -11, -9, -17, 0, -18.5);
    ctx.bezierCurveTo(9, -17, 20, -11, 21, 1);
    ctx.lineTo(21, 15);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Right-side soft felt shading
    ctx.fillStyle = 'rgba(30, 38, 34, 0.09)';
    ctx.beginPath();
    ctx.moveTo(2, -18); ctx.bezierCurveTo(11, -16, 20, -10, 21, 1);
    ctx.lineTo(21, 15); ctx.lineTo(7, 15); ctx.closePath();
    ctx.fill();

    // Tunduk smoke-ring crown + ornamental woven ribbon
    ctx.fillStyle = pal.accent2;
    ctx.beginPath();
    ctx.ellipse(0, -17.5, 6.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(-20.5, 1.5); ctx.lineTo(20.5, 1.5); ctx.stroke();
    ctx.strokeStyle = pal.accent2;
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(-20.5, 4.2); ctx.lineTo(20.5, 4.2); ctx.stroke();

    // Painted wooden double-door
    ctx.fillStyle = pal.accent2;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    ctx.fillRect(-5, 3, 10, 12);
    ctx.strokeRect(-5, 3, 10, 12);
    ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, 15); ctx.stroke();
  } else if (kind === 'watchtower') {
    // Caucasus Svaneti / Armenian Stone Fortress Watchtower with Conical Roof
    drawGroundIntegration(ctx, 24, ink, dark, 17);
    drawMiniCypress(ctx, 16, 17, 16, pal.foliage, ink);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    ctx.fillStyle = warmStone;
    ctx.beginPath();
    ctx.moveTo(-11, 17); ctx.lineTo(-8, -24); ctx.lineTo(8, -24); ctx.lineTo(11, 17); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Machicolated stone crown + conical slate roof
    ctx.fillStyle = stoneMid;
    ctx.fillRect(-9.5, -27.5, 19, 3.8);
    ctx.strokeRect(-9.5, -27.5, 19, 3.8);
    ctx.fillStyle = pal.accent2;
    ctx.beginPath();
    ctx.moveTo(-11, -27.5); ctx.lineTo(0, -39); ctx.lineTo(11, -27.5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Stone courses + arched arrow slits
    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.6;
    for (const ly of [-14, -4, 6]) {
      ctx.beginPath(); ctx.moveTo(-8.5, ly); ctx.lineTo(8.5, ly); ctx.stroke();
    }
    ctx.fillStyle = roofDark;
    ctx.fillRect(-1.5, -19, 3, 5.5);
    ctx.fillRect(-1.5, -8, 3, 5.5);
  }

  // =========================================================================
  // 3. NUSANTARA & SOUTHEAST ASIA (CANDI, RUMAH ADAT, PHINISI, WAT, ANGKOR)
  // =========================================================================
  else if (kind === 'candi') {
    // Borobudur-Inspired Terraced Volcanic Stone Candi Monument with Bell Stupas
    drawGroundIntegration(ctx, 40, ink, dark, 17);
    drawMiniPalm(ctx, -31, 17, 20, -4, pal.foliage, ink);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;

    const terraces = [
      { w: 58, y: 10.5, h: 6.5 },
      { w: 46, y: 4, h: 6.5 },
      { w: 34, y: -2.5, h: 6.5 },
      { w: 22, y: -8.5, h: 6.0 },
    ];
    for (let i = 0; i < terraces.length; i++) {
      const t = terraces[i];
      ctx.fillStyle = i % 2 === 0 ? stoneMid : warmStone;
      ctx.fillRect(-t.w / 2, t.y, t.w, t.h);
      ctx.strokeRect(-t.w / 2, t.y, t.w, t.h);
      // Central staircase indentation
      ctx.fillStyle = stoneDeep;
      ctx.fillRect(-4, t.y, 8, t.h);
      ctx.strokeRect(-4, t.y, 8, t.h);
    }

    // Flanking rows of bell stupas on upper terraces
    ctx.fillStyle = warmStone;
    for (const [sx, sy] of [[-19, 4], [19, 4], [-13, -2.5], [13, -2.5]]) {
      ctx.beginPath();
      ctx.arc(sx, sy - 2.8, 3.2, Math.PI, 0);
      ctx.lineTo(sx + 3.2, sy); ctx.lineTo(sx - 3.2, sy); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx, sy - 6); ctx.lineTo(sx, sy - 8.5); ctx.stroke();
    }

    // Grand central crowning stupa
    ctx.fillStyle = warmStone;
    ctx.beginPath();
    ctx.moveTo(-8.5, -8.5);
    ctx.bezierCurveTo(-9.5, -20, -4, -24, 0, -26.5);
    ctx.bezierCurveTo(4, -24, 9.5, -20, 8.5, -8.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.moveTo(0, -26.5); ctx.lineTo(0, -35.5); ctx.stroke();
  } else if (kind === 'rumahadat') {
    // Minangkabau Rumah Gadang / Toraja Multi-Spired Gonjong Roof House
    drawGroundIntegration(ctx, 36, ink, dark, 17);
    drawMiniPalm(ctx, 29, 17, 21, 5, pal.foliage, ink);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;

    // Elevated carved timber stilts
    ctx.fillStyle = stoneDeep;
    for (const sx of [-18, -9, 0, 9, 18]) {
      ctx.fillRect(sx - 1.3, 6, 2.6, 11);
      ctx.strokeRect(sx - 1.3, 6, 2.6, 11);
    }
    // Carved wooden body with ornate fascia panel
    ctx.fillStyle = warmStone;
    ctx.beginPath();
    ctx.moveTo(-21, 6); ctx.lineTo(-23, -6); ctx.lineTo(23, -6); ctx.lineTo(21, 6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-19, -4, 38, 3.2);
    ctx.fillStyle = roofDark;
    for (const wx of [-12, 0, 12]) ctx.fillRect(wx - 2.5, 0, 5, 4);

    // Sweeping four-spire gonjong curved roof
    ctx.fillStyle = roofDark;
    ctx.beginPath();
    ctx.moveTo(-31, -24);
    ctx.quadraticCurveTo(-16, -9, -9, -20);
    ctx.quadraticCurveTo(0, -10, 9, -20);
    ctx.quadraticCurveTo(16, -9, 31, -24);
    ctx.lineTo(25, -5);
    ctx.lineTo(-25, -5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Subtle roof ridge highlight
    ctx.strokeStyle = gold;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-28, -21); ctx.quadraticCurveTo(0, -9, 28, -21);
    ctx.stroke();
  } else if (kind === 'phinisi') {
    // Authentic Nusantara Two-Mast Phinisi Schooner with 5 Billowing Sails & Wake Lines
    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-30, 14); ctx.quadraticCurveTo(0, 17, 32, 14);
    ctx.moveTo(-22, 17.5); ctx.quadraticCurveTo(4, 19.5, 24, 17.5);
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    // Bowsprit + sleek wooden hull
    ctx.beginPath(); ctx.moveTo(20, 6); ctx.lineTo(31, 0); ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.moveTo(-24, 6); ctx.lineTo(22, 6);
    ctx.quadraticCurveTo(18, 13.5, 11, 14);
    ctx.lineTo(-16, 14);
    ctx.quadraticCurveTo(-22, 12.5, -24, 6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = warmStone;
    ctx.fillRect(-18, 6, 34, 2.5);

    // Twin masts + billowing cream sails (mainsail, topsail, fore-gaff, jibs)
    ctx.fillStyle = snow;
    const sails = [
      [[-10, 4], [-10, -22], [1, -13], [2, 3]],
      [[-9, -24], [-9, -33], [-1, -23]],
      [[5, 4], [5, -18], [15, -10], [16, 3]],
      [[17, 3], [6, -16], [28, 0]],
    ];
    for (const poly of sails) {
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
  } else if (kind === 'wat' || kind === 'stupa') {
    // Golden Thai Chedi / Himalayan Stupa Sanctuary with Layered Base & Spire Rings
    drawGroundIntegration(ctx, 28, ink, dark, 17);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    ctx.fillStyle = warmStone;
    ctx.fillRect(-21, 11, 42, 6);
    ctx.strokeRect(-21, 11, 42, 6);
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(-16, 11);
    ctx.lineTo(-13, 3);
    ctx.bezierCurveTo(-13, -7, -5, -11, -3, -15);
    ctx.lineTo(0, -40);
    ctx.lineTo(3, -15);
    ctx.bezierCurveTo(5, -11, 13, -7, 13, 3);
    ctx.lineTo(16, 11);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Fine spire rings + sunlit left highlight
    ctx.fillStyle = 'rgba(255, 252, 232, 0.36)';
    ctx.beginPath();
    ctx.moveTo(-9, 10); ctx.lineTo(-5, -10); ctx.lineTo(0, -35); ctx.lineTo(-1, 10); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.7;
    for (const ry of [-18, -22, -26, -30]) {
      ctx.beginPath(); ctx.moveTo(-2.5, ry); ctx.lineTo(2.5, ry); ctx.stroke();
    }
  } else if (kind === 'angkor') {
    // Angkor Wat Five-Tower Lotus Sanctuary with Stepped Cloister Gallery
    drawGroundIntegration(ctx, 40, ink, dark, 17);
    drawMiniPalm(ctx, -33, 17, 19, -4, pal.foliage, ink);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    ctx.fillStyle = warmStone;
    ctx.fillRect(-30, 8, 60, 9); ctx.strokeRect(-30, 8, 60, 9);
    ctx.fillStyle = stoneMid;
    ctx.fillRect(-23, 2, 46, 6); ctx.strokeRect(-23, 2, 46, 6);

    const towers = [
      { x: -19, h: 18, w: 6.2 },
      { x: -9, h: 24, w: 6.8 },
      { x: 0, h: 35, w: 8.5 },
      { x: 9, h: 24, w: 6.8 },
      { x: 19, h: 18, w: 6.2 },
    ];
    for (const tw of towers) {
      ctx.fillStyle = tw.x === 0 ? warmStone : stoneMid;
      ctx.beginPath();
      ctx.moveTo(tw.x - tw.w, 2);
      ctx.bezierCurveTo(tw.x - tw.w * 0.8, 2 - tw.h * 0.55, tw.x - tw.w * 0.3, 2 - tw.h * 0.85, tw.x, 2 - tw.h);
      ctx.bezierCurveTo(tw.x + tw.w * 0.3, 2 - tw.h * 0.85, tw.x + tw.w * 0.8, 2 - tw.h * 0.55, tw.x + tw.w, 2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
  }

  // =========================================================================
  // 4. KOREA & CHINA (HANOK PALACE, GREAT WALL)
  // =========================================================================
  else if (kind === 'hanok') {
    // Gyeongbokgung / Gwanghwamun Dancheong Palace Gate with Stone Arch & Double Roof
    drawGroundIntegration(ctx, 38, ink, dark, 17);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    // Dressed granite wall with 3 stone arches
    ctx.fillStyle = warmStone;
    ctx.fillRect(-29, 4, 58, 13);
    ctx.strokeRect(-29, 4, 58, 13);
    ctx.fillStyle = roofDark;
    for (const [ax, ar] of [[-14, 4.2], [0, 5.5], [14, 4.2]]) {
      ctx.beginPath();
      ctx.arc(ax, 17, ar, Math.PI, 0);
      ctx.fill(); ctx.stroke();
    }
    // Red/teal Dancheong timber pavilion + sweeping double tiled roof
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-20, -6, 40, 10);
    ctx.strokeRect(-20, -6, 40, 10);
    ctx.fillStyle = pal.accent2;
    ctx.fillRect(-20, -8, 40, 2.8);
    ctx.fillStyle = roofDark;
    ctx.beginPath();
    ctx.moveTo(-31, -6);
    ctx.quadraticCurveTo(-12, -13, -9, -22);
    ctx.lineTo(9, -22);
    ctx.quadraticCurveTo(12, -13, 31, -6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Ridge line
    ctx.strokeStyle = paper;
    ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(-9, -22); ctx.lineTo(9, -22); ctx.stroke();
  } else if (kind === 'greatwall') {
    // Winding Great Wall Ridge with Stepped Crenellations & Beacon Watchtower
    drawGroundIntegration(ctx, 40, ink, dark, 16);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    ctx.fillStyle = warmStone;
    ctx.beginPath();
    ctx.moveTo(-38, 13);
    ctx.bezierCurveTo(-18, -3, -4, 4, 14, -4);
    ctx.quadraticCurveTo(26, -9, 38, -2);
    ctx.lineTo(38, 8);
    ctx.quadraticCurveTo(26, 2, 14, 7);
    ctx.bezierCurveTo(-4, 15, -18, 9, -38, 17);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Square beacon tower perched on ridge
    ctx.fillStyle = stoneMid;
    ctx.fillRect(-9, -18, 16, 20);
    ctx.strokeRect(-9, -18, 16, 20);
    for (let cx0 = -8; cx0 <= 4; cx0 += 4) {
      ctx.fillRect(cx0, -21, 2.6, 3);
      ctx.strokeRect(cx0, -21, 2.6, 3);
    }
    ctx.fillStyle = roofDark;
    ctx.fillRect(-4, -12, 2.8, 4.5);
    ctx.fillRect(1.2, -12, 2.8, 4.5);
  }

  // =========================================================================
  // 5. MASTER CARTOGRAPHIC TERRAIN ENGRAVINGS (HIMALAYA, KARST, DUNES, FLORA)
  // =========================================================================
  else if (kind === 'himalaya' || kind === 'inkpeak' || kind === 'volcano' || kind === 'karst') {
    // Swiss / National Geographic Pen-and-Ink Mountain Range with Crisp Hachure Shading
    const peaks = kind === 'karst'
      ? [{ x: -24, w: 13, h: 26 }, { x: -4, w: 16, h: 36 }, { x: 17, w: 14, h: 28 }, { x: 32, w: 10, h: 18 }]
      : [{ x: -25, w: 22, h: 24 }, { x: 0, w: 30, h: 38 }, { x: 25, w: 21, h: 22 }];

    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.95;
    for (const pk of peaks) {
      // Sunlit left face
      ctx.fillStyle = kind === 'volcano' ? stoneMid : warmStone;
      ctx.beginPath();
      ctx.moveTo(pk.x - pk.w, 15);
      if (kind === 'karst') {
        ctx.bezierCurveTo(pk.x - pk.w * 0.7, 15 - pk.h * 0.85, pk.x - pk.w * 0.25, 15 - pk.h, pk.x, 15 - pk.h);
        ctx.bezierCurveTo(pk.x + pk.w * 0.25, 15 - pk.h, pk.x + pk.w * 0.7, 15 - pk.h * 0.85, pk.x + pk.w, 15);
      } else {
        ctx.lineTo(pk.x - pk.w * 0.32, 15 - pk.h * 0.58);
        ctx.lineTo(pk.x, 15 - pk.h);
        ctx.lineTo(pk.x + pk.w * 0.38, 15 - pk.h * 0.52);
        ctx.lineTo(pk.x + pk.w, 15);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right shaded ridge face + delicate pen-and-ink diagonal hachure strokes
      ctx.fillStyle = dark ? 'rgba(6, 18, 14, 0.34)' : 'rgba(42, 54, 48, 0.14)';
      ctx.beginPath();
      ctx.moveTo(pk.x, 15 - pk.h);
      ctx.lineTo(pk.x + pk.w * 0.38, 15 - pk.h * 0.52);
      ctx.lineTo(pk.x + pk.w, 15);
      ctx.lineTo(pk.x + 1, 15);
      ctx.lineTo(pk.x - 2, 15 - pk.h * 0.44);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = inkSoft;
      ctx.lineWidth = 0.65;
      for (let t = 0.25; t <= 0.85; t += 0.20) {
        ctx.beginPath();
        ctx.moveTo(pk.x + pk.w * 0.05 * t, 15 - pk.h * (1 - t));
        ctx.lineTo(pk.x + pk.w * t * 0.78, 15 - pk.h * (1 - t) + 6);
        ctx.stroke();
      }

      // Crisp alpine snow crest on tall peaks
      if (kind === 'himalaya' && pk.h > 26) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 0.85;
        ctx.fillStyle = snow;
        ctx.beginPath();
        ctx.moveTo(pk.x, 15 - pk.h);
        ctx.lineTo(pk.x + 10, 15 - pk.h + 13);
        ctx.lineTo(pk.x + 3, 15 - pk.h + 9.5);
        ctx.lineTo(pk.x - 2, 15 - pk.h + 14);
        ctx.lineTo(pk.x - 9.5, 15 - pk.h + 11.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.95;
    }
  } else if (kind === 'dunes') {
    // Sweeping Engraved Crescent Sand Dunes with Wind-Ripple Hachures
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    ctx.fillStyle = warmStone;
    ctx.beginPath();
    ctx.moveTo(-42, 14);
    ctx.bezierCurveTo(-24, -10, -8, -10, 8, 5);
    ctx.bezierCurveTo(20, -6, 32, -4, 44, 14);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Shaded slip-face on dune crest
    ctx.fillStyle = stoneDeep;
    ctx.beginPath();
    ctx.moveTo(-16, -6);
    ctx.quadraticCurveTo(-4, 4, 8, 14);
    ctx.lineTo(-22, 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-34, 9); ctx.quadraticCurveTo(-20, 4, -8, 10);
    ctx.moveTo(14, 9); ctx.quadraticCurveTo(26, 5, 38, 11);
    ctx.stroke();
  } else if (kind === 'terraces') {
    // Flowing Southeast Asian Rice Terrace Contour Hills
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.85;
    for (let i = 0; i < 4; i++) {
      const y = 13 - i * 6.2;
      const w = 36 - i * 6;
      ctx.fillStyle = i % 2 === 0 ? pal.foliage : warmStone;
      ctx.beginPath();
      ctx.moveTo(-w, y);
      ctx.quadraticCurveTo(0, y - 9.5, w, y);
      ctx.lineTo(w - 3, y + 4.5);
      ctx.quadraticCurveTo(0, y - 3.5, -(w - 3), y + 4.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
  } else if (kind === 'sakura' || kind === 'pine' || kind === 'cypress' || kind === 'palm' || kind === 'bamboo') {
    // Refined Botanical Map Vignettes
    drawGroundIntegration(ctx, 20, ink, dark, 15);
    if (kind === 'cypress') {
      drawMiniCypress(ctx, -8, 15, 29, pal.foliage, ink);
      drawMiniCypress(ctx, 4, 15, 23, pal.foliage, ink);
      drawMiniCypress(ctx, 13, 15, 17, pal.foliage, ink);
    } else if (kind === 'palm') {
      drawMiniPalm(ctx, -7, 15, 25, -6, pal.foliage, ink);
      drawMiniPalm(ctx, 7, 15, 20, 6, pal.foliage, ink);
    } else if (kind === 'bamboo') {
      ctx.strokeStyle = pal.foliage;
      ctx.lineWidth = 1.9;
      for (const bx of [-9, -1, 7]) {
        ctx.beginPath(); ctx.moveTo(bx, 15); ctx.quadraticCurveTo(bx + 2, -2, bx + 4.5, -24); ctx.stroke();
      }
      ctx.fillStyle = pal.foliage;
      for (const [lx, ly, ang] of [[-6, -15, -0.6], [4, -20, 0.5], [10, -10, 0.7], [-2, -5, -0.8], [6, -3, 0.6]]) {
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang);
        ctx.beginPath(); ctx.ellipse(5.5, 0, 6, 1.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    } else {
      // Sculpted Multi-Cloud Sakura / Japanese Pine Bonsai Silhouette
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-3, 15); ctx.quadraticCurveTo(-5, 3, 1, -6);
      ctx.moveTo(-2, 5); ctx.lineTo(-12, -2);
      ctx.moveTo(0, 1); ctx.lineTo(12, -4);
      ctx.stroke();
      ctx.fillStyle = kind === 'sakura' ? pal.blossom : pal.foliage;
      ctx.lineWidth = 0.85;
      for (const [cx0, cy0, rx, ry] of [[-12, -4, 11, 5.5], [12, -6, 10.5, 5.2], [0, -12, 13.5, 6.5]]) {
        ctx.beginPath();
        ctx.ellipse(cx0, cy0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
    }
  }

  // =========================================================================
  // 6. ICONIC COUNTRY-SPECIFIC WONDERS (AFGHANISTAN, JAPAN, ARABIA, SEA)
  // =========================================================================
  else if (kind === 'bandeamir') {
    // Band-e Amir Turquoise Alpine Lakes & Red-Ochre Canyon Cliffs (Afghanistan)
    drawGroundIntegration(ctx, 42, ink, dark, 17);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    // Stratified terracotta sandstone mesa cliffs behind the lakes
    ctx.fillStyle = dark ? '#6e4e3a' : '#cfa078';
    ctx.beginPath();
    ctx.moveTo(-40, 2);
    ctx.lineTo(-34, -18); ctx.lineTo(-14, -20); ctx.lineTo(-4, -12);
    ctx.lineTo(12, -23); ctx.lineTo(31, -21); ctx.lineTo(40, 2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Cliff strata lines
    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-34, -11); ctx.lineTo(-6, -11);
    ctx.moveTo(6, -15); ctx.lineTo(34, -14);
    ctx.stroke();
    // Upper & lower vivid lapis-turquoise travertine lakes
    const lakeColor = dark ? '#2d9ab0' : '#329ab5';
    const lakeLight = dark ? '#58c4d8' : '#74cfe0';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.85;
    ctx.fillStyle = lakeColor;
    ctx.beginPath();
    ctx.ellipse(-10, 3, 22, 6.5, -0.05, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = lakeLight;
    ctx.beginPath();
    ctx.ellipse(12, 11, 24, 6.2, 0.04, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // White travertine waterfall dam spillways
    ctx.strokeStyle = snow;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-1, 6); ctx.lineTo(1, 10);
    ctx.moveTo(4, 6.5); ctx.lineTo(6, 10.5);
    ctx.stroke();
  } else if (kind === 'bamiyan') {
    // Bamiyan Carved Sandstone Cliff Alcoves & Woven Silk Road Caravan Tents
    drawGroundIntegration(ctx, 40, ink, dark, 17);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    // Tall carved ochre cliff face
    ctx.fillStyle = dark ? '#635342' : '#d7be96';
    ctx.beginPath();
    ctx.moveTo(-36, 14);
    ctx.lineTo(-32, -16); ctx.lineTo(-16, -24); ctx.lineTo(8, -22);
    ctx.lineTo(28, -14); ctx.lineTo(35, 14);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Sculpted arched cliff niches
    ctx.fillStyle = dark ? '#222b28' : '#6c5740';
    for (const [nx, nw, nh] of [[-17, 5, 19], [-2, 4, 15], [12, 3.2, 11]]) {
      ctx.beginPath();
      ctx.moveTo(nx - nw, 10); ctx.lineTo(nx - nw, 10 - nh * 0.65);
      ctx.quadraticCurveTo(nx, 10 - nh * 1.15, nx + nw, 10 - nh * 0.65);
      ctx.lineTo(nx + nw, 10); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    // Colorful Silk Road nomadic tents in foreground valley
    for (const [tx, col] of [[-22, pal.accent], [22, pal.accent2]]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(tx - 10, 16.5); ctx.lineTo(tx, 6); ctx.lineTo(tx + 10, 16.5); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = paper;
      ctx.beginPath();
      ctx.moveTo(tx - 3, 16.5); ctx.lineTo(tx, 10); ctx.lineTo(tx + 3, 16.5); ctx.closePath();
      ctx.fill();
    }
    drawMiniCypress(ctx, 32, 16.5, 14, pal.foliage, ink);
  } else if (kind === 'bazaar') {
    // Silk Road / Kabul Mudbrick Vaulted Bazaar & Chaikhana Courtyard
    drawGroundIntegration(ctx, 40, ink, dark, 17);
    drawMiniCypress(ctx, -33, 17, 16, pal.foliage, ink);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    // Row of small mudbrick vaulted roof domes
    ctx.fillStyle = warmStone;
    for (const dx of [-18, -6, 6, 18]) {
      ctx.beginPath();
      ctx.arc(dx, -4, 6, Math.PI, 0);
      ctx.fill(); ctx.stroke();
    }
    // Arcade facade
    ctx.fillStyle = stoneMid;
    ctx.fillRect(-28, -4, 56, 20);
    ctx.strokeRect(-28, -4, 56, 20);
    // Striped terracotta & lapis market awnings + arched shop stalls
    for (let i = 0; i < 4; i++) {
      const sx = -22 + i * 14.5;
      ctx.fillStyle = dark ? '#182824' : '#4a392a';
      ctx.beginPath();
      ctx.arc(sx + 4, 8, 4.2, Math.PI, 0);
      ctx.lineTo(sx + 8.2, 16); ctx.lineTo(sx - 0.2, 16); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = i % 2 === 0 ? pal.accent2 : pal.accent;
      ctx.beginPath();
      ctx.moveTo(sx - 1.5, 2); ctx.lineTo(sx + 9.5, 2);
      ctx.lineTo(sx + 10.5, 6); ctx.lineTo(sx - 2.5, 6); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    // Tiny turquoise fountain basin in front
    ctx.fillStyle = pal.accent;
    ctx.beginPath(); ctx.ellipse(0, 17, 8, 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (kind === 'caravanbridge') {
    // Multi-Arch Stone Silk Road Bridge over Mountain River
    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.85;
    ctx.fillStyle = dark ? 'rgba(54, 148, 168, 0.42)' : 'rgba(72, 158, 176, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 38, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    ctx.fillStyle = warmStone;
    ctx.beginPath();
    ctx.moveTo(-34, 15);
    ctx.lineTo(-34, 3);
    ctx.quadraticCurveTo(0, -6, 34, 3);
    ctx.lineTo(34, 15);
    ctx.lineTo(24, 15);
    ctx.arc(16, 15, 8, 0, Math.PI, true);
    ctx.lineTo(8, 15);
    ctx.arc(0, 15, 9, 0, Math.PI, true);
    ctx.lineTo(-8, 15);
    ctx.arc(-16, 15, 8, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (kind === 'onsen') {
    // Traditional Japanese Ryokan & Steaming Stone Onsen Bathhouse
    drawGroundIntegration(ctx, 36, ink, dark, 16);
    drawMiniPineBough(ctx, -28, 15, 0.8, pal.foliage, ink);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    // Wooden ryokan pavilion
    ctx.fillStyle = warmStone;
    ctx.fillRect(-18, -8, 28, 18);
    ctx.strokeRect(-18, -8, 28, 18);
    ctx.fillStyle = paper;
    ctx.fillRect(-13, -3, 18, 9);
    ctx.strokeRect(-13, -3, 18, 9);
    // Shoji lattice lines
    ctx.strokeStyle = inkSoft; ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(-7, -3); ctx.lineTo(-7, 6);
    ctx.moveTo(-1, -3); ctx.lineTo(-1, 6);
    ctx.moveTo(-13, 1.5); ctx.lineTo(5, 1.5);
    ctx.stroke();
    // Dark tiled hip roof
    ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
    ctx.fillStyle = roofDark;
    ctx.beginPath();
    ctx.moveTo(-24, -7); ctx.quadraticCurveTo(-4, -18, 16, -7); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Stone-rimmed steaming turquoise hot spring pool
    ctx.fillStyle = dark ? '#388e9c' : '#65b9c9';
    ctx.beginPath(); ctx.ellipse(16, 12, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Delicate curling steam lines
    ctx.strokeStyle = dark ? 'rgba(220,242,240,0.55)' : 'rgba(255,253,245,0.88)';
    ctx.lineWidth = 1.25;
    for (const sx of [11, 17, 22]) {
      ctx.beginPath();
      ctx.moveTo(sx, 8); ctx.quadraticCurveTo(sx - 3, 2, sx + 1, -4);
      ctx.stroke();
    }
  } else if (kind === 'oasis') {
    // Desert Oasis Lagoon encircled by Date Palms & Sand Ridges
    drawGroundIntegration(ctx, 36, ink, dark, 16);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.85;
    ctx.fillStyle = dark ? '#2a858e' : '#4daab8';
    ctx.beginPath(); ctx.ellipse(0, 12, 24, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.foliage;
    ctx.beginPath(); ctx.ellipse(-18, 12, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(19, 12, 9, 3.2, 0, 0, Math.PI * 2); ctx.fill();
    drawMiniPalm(ctx, -18, 12, 24, -6, pal.foliage, ink);
    drawMiniPalm(ctx, -11, 10, 18, 4, pal.foliage, ink);
    drawMiniPalm(ctx, 18, 12, 22, 5, pal.foliage, ink);
  } else if (kind === 'petra') {
    // Rose-Sandstone Rock-Cut Treasury Facade (Petra / Levant)
    drawGroundIntegration(ctx, 32, ink, dark, 17);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    ctx.fillStyle = dark ? '#7d4d3e' : '#d58c6e';
    ctx.fillRect(-20, -24, 40, 41);
    ctx.strokeRect(-20, -24, 40, 41);
    // Classical pediment + columns + upper tholos urn
    ctx.fillStyle = dark ? '#96614f' : '#e4a487';
    ctx.beginPath(); ctx.moveTo(-21, -2); ctx.lineTo(0, -10); ctx.lineTo(21, -2); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -16, 5.5, Math.PI, 0); ctx.lineTo(5.5, -10); ctx.lineTo(-5.5, -10); ctx.closePath();
    ctx.fill(); ctx.stroke();
    for (const cx0 of [-14, -7, 7, 14]) {
      ctx.fillRect(cx0 - 1.5, -2, 3, 19);
      ctx.strokeRect(cx0 - 1.5, -2, 3, 19);
    }
    ctx.fillStyle = dark ? '#1e1918' : '#4a2f26';
    ctx.fillRect(-4, 5, 8, 12);
  } else if (kind === 'karstisles') {
    // Lush Emerald Karst Sea Islets (Raja Ampat / Ha Long Bay)
    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(0, 14, 34, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9;
    for (const [ix, iw, ih] of [[-18, 11, 16], [0, 14, 24], [18, 10, 14]]) {
      ctx.fillStyle = stoneMid;
      ctx.beginPath();
      ctx.moveTo(ix - iw, 13);
      ctx.quadraticCurveTo(ix - iw * 0.7, 13 - ih, ix, 13 - ih);
      ctx.quadraticCurveTo(ix + iw * 0.7, 13 - ih, ix + iw, 13);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.foliage;
      ctx.beginPath();
      ctx.ellipse(ix, 13 - ih + 3, iw * 0.72, ih * 0.36, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  // Subtle editorial cartographic serif nameplate right under hero monuments
  if (label) {
    ctx.font = 'italic 600 9.8px "Instrument Serif", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = dark ? 'rgba(13, 30, 24, 0.85)' : 'rgba(248, 243, 229, 0.90)';
    ctx.strokeText(label, 0, 20.5);
    ctx.fillStyle = dark ? 'rgba(232, 226, 206, 0.84)' : 'rgba(46, 56, 50, 0.84)';
    ctx.fillText(label, 0, 20.5);
  }

  ctx.restore();
}

// Lightweight background landscape clusters (hills, oasis groves, hamlets, dune ripples)
// that bring empty plains to life without competing with hero monuments or the road!
export function drawTerrainCluster(ctx, kind, cx, cy, scale, pal, dark) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const ink = dark ? 'rgba(196, 220, 210, 0.42)' : 'rgba(54, 68, 60, 0.44)';

  if (kind === 'hills') {
    // Soft rolling foothills with delicate cartographic hatching
    ctx.fillStyle = dark ? 'rgba(66, 98, 82, 0.34)' : 'rgba(176, 166, 134, 0.28)';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.8;
    for (const [hx, hy, rx, ry] of [[-18, 4, 20, 10], [8, 2, 24, 13], [26, 6, 16, 8]]) {
      ctx.beginPath();
      ctx.moveTo(hx - rx, hy);
      ctx.quadraticCurveTo(hx, hy - ry * 1.4, hx + rx, hy);
      ctx.fill();
      ctx.stroke();
      // Right-flank fine hachures
      ctx.beginPath();
      ctx.moveTo(hx + rx * 0.2, hy - ry * 0.6); ctx.lineTo(hx + rx * 0.45, hy - 1);
      ctx.moveTo(hx + rx * 0.45, hy - ry * 0.4); ctx.lineTo(hx + rx * 0.68, hy - 1);
      ctx.stroke();
    }
  } else if (kind === 'grove') {
    // Soft green orchard / oasis tree patch
    ctx.fillStyle = dark ? 'rgba(58, 114, 78, 0.24)' : 'rgba(128, 168, 116, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [tx, ty, r] of [[-12, 1, 5.2], [-3, -2, 6], [7, 0, 5.4], [14, 3, 4.4]]) {
      ctx.fillStyle = pal.foliage;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(tx, ty, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'hamlet') {
    // Tiny cartographic Silk Road / countryside village cluster (3 tiny cottages + tree)
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.75;
    for (const [hx, hy, hw, hh] of [[-12, 2, 9, 6], [0, -1, 11, 7], [12, 3, 8, 5.5]]) {
      ctx.fillStyle = dark ? '#4b5a4d' : '#efe3c6';
      ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
      ctx.strokeRect(hx - hw / 2, hy - hh, hw, hh);
      ctx.fillStyle = pal.accent2;
      ctx.beginPath();
      ctx.moveTo(hx - hw / 2 - 1.5, hy - hh);
      ctx.lineTo(hx, hy - hh - 4.2);
      ctx.lineTo(hx + hw / 2 + 1.5, hy - hh);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    drawMiniCypress(ctx, -20, 4, 11, pal.foliage, ink);
  } else if (kind === 'grass') {
    // Delicate cartographic steppe / grass tuft ticks
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.75;
    for (const [gx, gy] of [[-12, 2], [0, -2], [11, 3]]) {
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 2.5, gy - 5);
      ctx.moveTo(gx, gy); ctx.lineTo(gx + 0.5, gy - 6.2);
      ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 4.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

