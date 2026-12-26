// Deterministic Daily Expedition (3-round challenge) for Sapa Asia Quest.

export const DAILY_CHALLENGE_XP = 45;

const DAILY_TABOOS = [
  'Masuk ke ruang tamu rumah warga lokal sambil tetap memakai sepatu luar yang kotor.',
  'Berbicara keras-keras dan memotong pembicaraan saat berkunjung ke tempat ibadah setempat.',
  'Menunjuk langsung wajah orang yang lebih tua dengan jari telunjuk saat meminta bantuan.',
  'Menolak jamuan minum dari tuan rumah secara ketus tanpa ucapan terima kasih.',
  'Memotret warga lokal dari jarak sangat dekat tanpa meminta izin terlebih dahulu.',
  'Menancapkan sumpit tegak lurus di tengah mangkuk nasi saat sedang beristirahat makan.',
];

function hashDateSeed(dateKey) {
  let h = 2166136261;
  const s = String(dateKey || '2026-01-01');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function trimCopy(text, maxLen = 120) {
  const clean = String(text || '').trim().replace(/\s+/g, ' ');
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).replace(/\s+\S*$/, '')}…`;
}

export function formatIndonesianDate(dateKey) {
  const [y, m, d] = String(dateKey || '').split('-').map(Number);
  if (!y || !m || !d) return String(dateKey || '');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d} ${months[(m - 1) % 12]} ${y}`;
}

export function computeNextDailyStreak(prevChallenge, todayKey) {
  if (!prevChallenge?.lastCompletedDate) return 1;
  if (prevChallenge.lastCompletedDate === todayKey) return Math.max(1, Number(prevChallenge.streak) || 1);
  const prevDate = new Date(`${prevChallenge.lastCompletedDate}T00:00:00`);
  const currDate = new Date(`${todayKey}T00:00:00`);
  const diffDays = Math.round((currDate - prevDate) / 86400000);
  if (diffDays === 1) return (Number(prevChallenge.streak) || 0) + 1;
  return 1;
}

export function buildDailySession(pool, dateKey, asiaFacts, getCountryPhoto) {
  const valid = pool.filter(c => asiaFacts[c.id]);
  if (valid.length < 4) return null;
  const rng = createRng(hashDateSeed(`sapa-asia-daily-${dateKey}`));
  const picked = seededShuffle(valid, rng);

  const mapCountry = picked[0];
  const audioCountry = picked[1];
  const etiqCountry = picked[2];

  const mapFact = asiaFacts[mapCountry.id];
  const audioFact = asiaFacts[audioCountry.id];
  const etiqFact = asiaFacts[etiqCountry.id];

  const audioDecoys = seededShuffle(valid.filter(c => c.id !== audioCountry.id), rng).slice(0, 2);
  const audioOptions = seededShuffle([
    {
      id: audioCountry.id,
      label: `${audioCountry.name} — "${audioFact.meaning}"`,
      sub: `Bahasa ${audioFact.language}`,
      correct: true,
    },
    ...audioDecoys.map(d => ({
      id: d.id,
      label: `${d.name} — "${asiaFacts[d.id]?.meaning || 'Halo'}"`,
      sub: `Bahasa ${asiaFacts[d.id]?.language || d.region}`,
      correct: false,
    })),
  ], rng);

  const isPositiveCard = rng() >= 0.45;
  const tabooLine = DAILY_TABOOS[Math.floor(rng() * DAILY_TABOOS.length)];

  return {
    dateKey,
    roundIdx: 0, // 0: Radar Peta, 1: Telinga Penjelajah, 2: Refleks Etika, 3: Selesai
    score: 0,
    completed: false,
    xpAwarded: 0,
    rounds: [
      {
        kind: 'daily-map',
        title: 'Ronde 1 · Radar Peta Asia',
        country: mapCountry,
        photo: getCountryPhoto(mapCountry.id),
        clues: [
          `Ibu kota: ${mapFact.capital}`,
          `Kawasan: ${mapCountry.region}`,
          `Sapaan khas: "${audioOrMeaning(mapFact)}"`,
        ],
        attempts: 0,
        lastWrong: null,
        lastGuessId: null,
        solved: false,
        firstTry: true,
      },
      {
        kind: 'daily-audio',
        title: 'Ronde 2 · Telinga Penjelajah',
        country: audioCountry,
        photo: getCountryPhoto(audioCountry.id),
        script: audioFact.script,
        reading: audioFact.reading,
        lang: audioFact.lang || 'en-US',
        language: audioFact.language,
        meaning: audioFact.meaning,
        options: audioOptions,
        pickedId: null,
        speaking: false,
        slowMode: false,
        solved: false,
        firstTry: true,
        feedback: '',
      },
      {
        kind: 'daily-etiquette',
        title: 'Ronde 3 · Refleks Etika',
        country: etiqCountry,
        photo: getCountryPhoto(etiqCountry.id),
        statement: isPositiveCard ? trimCopy(etiqFact.etiquette, 136) : tabooLine,
        shouldDo: isPositiveCard,
        explain: isPositiveCard
          ? `Santun! Di ${etiqCountry.name} (${etiqFact.capital}), kebiasaan ini menunjukkan rasa hormat pada tuan rumah.`
          : `Tepat untuk dihindari! Di ${etiqCountry.name}, sikap yang dianjurkan: ${trimCopy(etiqFact.etiquette, 110)}`,
        verdict: null,
        solved: false,
        firstTry: true,
        feedback: '',
      },
    ],
  };
}

function audioOrMeaning(fact) {
  return `${fact.reading} (${fact.meaning})`;
}

export function renderDailyView(daily, { escapeHtml, svgs, streak = 0, alreadyClaimedToday = false }) {
  const stepLabels = ['01 Peta', '02 Sapaan', '03 Etika'];
  const headerBar = `
    <div class="qt-play-topbar">
      <button type="button" class="qt-back-btn" data-qt-daily-exit>
        ${svgs.back}
        <span>Balai Ekspedisi</span>
      </button>
      <div class="qt-daily-steps" aria-label="Progres Tantangan Harian">
        ${stepLabels.map((lbl, idx) => `
          <span class="qt-daily-step-dot ${daily.roundIdx === idx ? 'is-now' : daily.roundIdx > idx ? 'is-done' : ''}">${lbl}</span>
        `).join('')}
      </div>
      <span class="qt-play-step-pill">${formatIndonesianDate(daily.dateKey)}</span>
    </div>
  `;

  if (daily.completed || daily.roundIdx >= 3) {
    return `
      <div class="qt-daily-shell">
        ${headerBar}
        <section class="qt-daily-summary qt-anim-stage">
          <span class="qt-hud-kicker">Tantangan Harian tuntas</span>
          <h2>Ekspedisi ${escapeHtml(formatIndonesianDate(daily.dateKey))} selesai</h2>
          <p class="qt-stage-prompt">Kamu menuntaskan 3 ronde lintas negara hari ini. Datang lagi besok untuk rute harian baru.</p>
          <div class="qt-daily-summary-stats">
            <div class="qt-daily-stat-box">
              <small>Akurasi percobaan 1</small>
              <strong>${daily.score} / 3</strong>
            </div>
            <div class="qt-daily-stat-box">
              <small>Bonus harian</small>
              <strong>${daily.xpAwarded > 0 ? `+${daily.xpAwarded} XP` : alreadyClaimedToday ? 'Sudah diklaim' : `+${DAILY_CHALLENGE_XP} XP`}</strong>
            </div>
            <div class="qt-daily-stat-box">
              <small>Runtutan harian</small>
              <strong>${streak} hari</strong>
            </div>
          </div>
          <div class="qt-stage-footer-row" style="justify-content:center; margin-top:6px;">
            <button type="button" class="qt-btn-primary" data-qt-daily-exit>
              <span>Kembali ke Balai Ekspedisi</span>
              ${svgs.arrowR}
            </button>
          </div>
        </section>
      </div>
    `;
  }

  const r = daily.rounds[daily.roundIdx];
  let body = '';

  if (r.kind === 'daily-map') {
    const hudCls = r.solved ? 'is-good' : r.lastWrong ? 'is-warn' : '';
    const angle = r.solved ? 0 : (r.lastWrong?.bearing?.angle ?? 0);
    const kmVal = r.solved ? 0 : (r.lastWrong?.km ?? null);
    body = `
      <div class="qt-stage-map qt-anim-stage">
        <div class="qt-stage-head-row">
          <div>
            <p class="qt-stage-eyebrow">${escapeHtml(r.title)}</p>
            <h2>Temukan ${escapeHtml(r.country.name)} di peta Asia</h2>
          </div>
          <div class="qt-stage-tools">
            <button type="button" class="qt-chip-btn" data-qt-daily-map-region>Fokus ${escapeHtml(r.country.region)}</button>
            <button type="button" class="qt-chip-btn is-amber" data-qt-daily-map-reveal ${r.attempts >= 2 && !r.solved ? '' : 'hidden'}>Tunjukkan Lokasi</button>
          </div>
        </div>
        <div class="qt-radar-hud ${hudCls}" data-qt-daily-radar>
          <div class="qt-radar-dial-wrap">
            <span class="qt-compass-dial" aria-hidden="true">
              <span class="qt-compass-needle-dial" data-qt-daily-needle style="transform:rotate(${angle}deg)">${r.solved ? svgs.check : svgs.compass}</span>
            </span>
            <div class="qt-radar-copy" data-qt-daily-map-fb>
              ${r.solved
                ? `<strong>Mendarat di ${escapeHtml(r.country.name)}!</strong> ${escapeHtml(r.clues[0])} · ${escapeHtml(r.clues[1])}.`
                : r.lastWrong
                  ? `<strong>${escapeHtml(r.lastWrong.name)}</strong> belum tepat — arahkan ke <strong>${escapeHtml(r.lastWrong.bearing.label)}</strong>.`
                  : `Petunjuk: <strong>${escapeHtml(r.clues[0])}</strong> · ${escapeHtml(r.clues[1])} · ${escapeHtml(r.clues[2])}`}
            </div>
          </div>
          <div class="qt-odometer-box" aria-label="Jarak ke target">
            <strong data-qt-daily-odo>${kmVal === null ? '—' : kmVal.toLocaleString('id-ID')}</strong>
            <small>km</small>
          </div>
        </div>
        <div class="qt-map-canvas-wrap">
          <canvas id="qt-daily-map-canvas" class="qt-map-canvas" aria-label="Peta Asia 2D Tantangan Harian"></canvas>
          <div class="qt-map-zoom-pad" role="group" aria-label="Kontrol zoom peta">
            <button type="button" class="qt-zoom-btn" data-qt-daily-zoom="in" aria-label="Perbesar peta">${svgs.plus}</button>
            <button type="button" class="qt-zoom-btn" data-qt-daily-zoom="out" aria-label="Perkecil peta">${svgs.minus}</button>
            <button type="button" class="qt-zoom-btn" data-qt-daily-zoom="reset" aria-label="Reset tampilan peta">${svgs.reset}</button>
          </div>
        </div>
        <div class="qt-stage-footer" data-qt-daily-map-foot ${r.solved ? '' : 'hidden'}>
          <button type="button" class="qt-btn-primary" data-qt-daily-next>
            <span>Lanjut Ronde 2 · Telinga Penjelajah</span>
            ${svgs.arrowR}
          </button>
        </div>
      </div>
    `;
  } else if (r.kind === 'daily-audio') {
    body = `
      <div class="qt-stage-card qt-anim-stage">
        <div class="qt-stage-photo">
          <img src="${escapeHtml(r.photo)}" alt="Suasana negara Asia" width="440" height="524" decoding="async" />
          <div class="qt-stage-scrim"></div>
          <div class="qt-stage-photo-meta">
            <span class="qt-stage-tag">Tantangan Harian · Ronde 2 / 3</span>
            <p class="qt-stage-caption">Dengar sapaan aslinya lalu cocokkan negara & artinya</p>
          </div>
        </div>
        <div class="qt-stage-body">
          <div class="qt-step-content">
            <p class="qt-stage-eyebrow">${escapeHtml(r.title)}</p>
            <h2>Sapaan apakah yang terdengar ini?</h2>
            <div class="qt-audio-hero ${r.speaking ? 'is-speaking' : ''}">
              <div class="qt-script-block">
                <strong class="qt-script-main">${escapeHtml(r.script)}</strong>
                <span class="qt-script-read">${escapeHtml(r.reading)}</span>
              </div>
              <div class="qt-audio-right">
                <div class="qt-eq-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
                <div class="qt-audio-btns">
                  <button type="button" class="qt-audio-btn is-primary" data-qt-daily-play="normal">${svgs.play}<span>Dengar</span></button>
                  <button type="button" class="qt-audio-btn" data-qt-daily-play="slow">0.75×</button>
                </div>
              </div>
            </div>
            <div class="qt-options-list">
              ${r.options.map(opt => {
                const isPicked = r.pickedId === opt.id;
                const cls = isPicked ? (opt.correct ? 'is-good' : 'is-warn') : (r.solved && opt.correct ? 'is-good' : '');
                return `
                  <button type="button" class="qt-opt-btn ${cls}" data-qt-daily-audio-opt="${escapeHtml(opt.id)}" ${r.solved ? 'disabled' : ''}>
                    <span><strong>${escapeHtml(opt.label)}</strong><small>${escapeHtml(opt.sub)}</small></span>
                  </button>
                `;
              }).join('')}
            </div>
            ${r.feedback ? `<p class="qt-feedback ${r.solved ? 'is-good' : 'is-warn'}"><span>${escapeHtml(r.feedback)}</span></p>` : ''}
          </div>
          <div class="qt-stage-footer">
            ${r.solved ? `
              <button type="button" class="qt-btn-primary" data-qt-daily-next>
                <span>Lanjut Ronde 3 · Refleks Etika</span>
                ${svgs.arrowR}
              </button>
            ` : `<span class="qt-footer-hint">Putar audio lalu pilih negara & arti yang tepat</span>`}
          </div>
        </div>
      </div>
    `;
  } else if (r.kind === 'daily-etiquette') {
    body = `
      <div class="qt-stage-card qt-anim-stage">
        <div class="qt-stage-photo">
          <img src="${escapeHtml(r.photo)}" alt="${escapeHtml(r.country.name)}" width="440" height="524" decoding="async" />
          <div class="qt-stage-scrim"></div>
          <div class="qt-stage-photo-meta">
            <span class="qt-stage-tag">${escapeHtml(r.country.name)} · Ronde 3 / 3</span>
            <p class="qt-stage-caption">Geser kartu kiri/kanan atau pilih sikap paling santun</p>
          </div>
        </div>
        <div class="qt-stage-body">
          <div class="qt-step-content">
            <p class="qt-stage-eyebrow">${escapeHtml(r.title)} · ${escapeHtml(r.country.name)}</p>
            <div class="qt-swipe-deck">
              <div class="qt-swipe-card ${r.verdict === 'right' ? 'is-good' : r.verdict === 'wrong' ? 'is-warn' : ''}" data-qt-daily-swipe tabindex="0" aria-label="Kartu etika: geser kiri untuk Pantang, geser kanan untuk Santun">
                <div class="qt-swipe-stamp-cue">
                  <span class="qt-swipe-cue-left">← Geser kiri: Pantang</span>
                  <span class="qt-swipe-cue-right">Geser kanan: Santun →</span>
                </div>
                <p>${escapeHtml(r.statement)}</p>
              </div>
              <div class="qt-judge-btns">
                <button type="button" class="qt-judge-btn is-avoid" data-qt-daily-judge="avoid" ${r.solved ? 'disabled' : ''}>
                  ${svgs.close}
                  <span>Pantang (Hindari)</span>
                </button>
                <button type="button" class="qt-judge-btn is-do" data-qt-daily-judge="do" ${r.solved ? 'disabled' : ''}>
                  ${svgs.check}
                  <span>Santun (Lakukan)</span>
                </button>
              </div>
            </div>
            ${r.feedback ? `<p class="qt-feedback ${r.solved ? 'is-good' : 'is-warn'}"><span>${escapeHtml(r.feedback)}</span></p>` : ''}
          </div>
          <div class="qt-stage-footer">
            ${r.solved ? `
              <button type="button" class="qt-btn-primary" data-qt-daily-next>
                <span>Selesaikan Tantangan (+${DAILY_CHALLENGE_XP} XP)</span>
                ${svgs.arrowR}
              </button>
            ` : `<span class="qt-footer-hint">Geser kartu atau tekan tombol Pantang / Santun</span>`}
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="qt-daily-shell">
      ${headerBar}
      ${body}
    </div>
  `;
}
