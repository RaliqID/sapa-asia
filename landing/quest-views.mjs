import { ASIA_FACTS, getCountryPhoto } from './asia-facts.mjs';
import { countrySlug } from './profile/slug.mjs';
import { formatCoordinates } from './quest-tactile.mjs';
import { DAILY_CHALLENGE_XP, formatIndonesianDate } from './quest-daily.mjs';
import {
  PANORAMA_H, PANORAMA_POINTS, PANORAMA_W, buildPanoramicRoadsSvg,
  buildRoadCruiserHtml, getCountrySceneryTheme, getMaxUnlockedStopIdx,
  getSceneryThemeLabel, getThemePanoramaPoints,
} from './quest-scenery.mjs';
import { RANKED_TIMER_BONUS_XP, computeQuestTierRank, formatClockSec } from './quest-challenge.mjs';
import {
  BESPOKE_ETIQUETTE, BOSS_STOP_IDX, COUNTRY_RANKS, DAILY_QUEST_GOAL,
  QUEST_SVG, REGION_FILTERS, TOTAL_STOPS, XP_COUNTRY_BONUS,
  escapeHtml, getCountryStars, getNextStopIdx, isBossUnlocked, padPos,
} from './quest-data.mjs';
import { buildCountryStops, buildStopStudyBrief } from './quest-stop-builder.mjs';

function renderLobbyDispatch({ pool, store, atlasSelectedId }) {
  const resumeCountry = (atlasSelectedId && pool.find(c => c.id === atlasSelectedId))
    || (store.lastCountryId && pool.find(c => c.id === store.lastCountryId))
    || pool.find(c => c.id === 'JPN')
    || pool[0];
  const resumeFact = resumeCountry ? ASIA_FACTS[resumeCountry.id] : null;
  const resumeStars = resumeCountry ? getCountryStars(store, resumeCountry.id).length : 0;
  const resumeNextStop = resumeCountry ? getNextStopIdx(getCountryStars(store, resumeCountry.id)) + 1 : 1;
  const dc = store.dailyChallenge || {};
  const dailyDone = Boolean(dc.completed && dc.dateKey === store.today);
  const dailyStreak = Number(dc.streak) || 0;

  return `<section class="qt-dispatch-row" aria-label="Tantangan Harian dan Lanjutkan Misi">
    <article class="qt-boarding-card" id="qt-daily-card">
      <div class="qt-boarding-top">
        <span class="qt-boarding-label"><i class="qt-live-dot" aria-hidden="true"></i>Tantangan Harian · 3 Ronde</span>
        <span class="qt-boarding-date">${escapeHtml(formatIndonesianDate(store.today))}</span>
      </div>
      <div class="qt-boarding-body">
        <h2>${dailyDone ? 'Tantangan hari ini sudah tuntas' : 'Ekspedisi kilat lintas 3 negara'}</h2>
        <p>${dailyDone
          ? `Akurasi hari ini ${dc.score || 3}/3 · Runtutan harian ${Math.max(1, dailyStreak)} hari. Kamu tetap bisa memainkannya ulang untuk latihan.`
          : 'Tiga ronde berurutan dengan rute baru tiap hari: tebak peta kompas, dengar sapaan asli, lalu uji refleks etika.'}</p>
        <div class="qt-boarding-rounds" aria-hidden="true">
          <span class="qt-boarding-tag">01 Radar Peta</span>
          <span class="qt-boarding-tag">02 Telinga Penjelajah</span>
          <span class="qt-boarding-tag">03 Refleks Etika</span>
        </div>
      </div>
      <div class="qt-boarding-foot">
        <span class="qt-boarding-reward">
          <span>${dailyDone ? `✓ +${DAILY_CHALLENGE_XP} XP diklaim` : `+${DAILY_CHALLENGE_XP} XP Harian`}</span>
          <span aria-hidden="true">·</span>
          <span>Runtutan ${dailyStreak} hari</span>
        </span>
        <button type="button" class="qt-boarding-btn ${dailyDone ? 'is-done' : ''}" data-qt-start-daily>
          <span>${dailyDone ? 'Mainkan Ulang' : 'Mulai Tantangan'}</span>${QUEST_SVG.arrowR}
        </button>
      </div>
    </article>
    ${resumeCountry ? `<article class="qt-resume-card">
      <div class="qt-resume-media">
        <img src="${escapeHtml(getCountryPhoto(resumeCountry.id))}" alt="${escapeHtml(resumeCountry.name)}" width="220" height="220" decoding="async" />
        <span class="qt-resume-iso">${escapeHtml(resumeCountry.id)}</span>
      </div>
      <div class="qt-resume-body">
        <span class="qt-resume-kicker">${resumeStars > 0 ? 'Lanjutkan ekspedisi' : 'Tujuan siap dibuka'}</span>
        <h2>${escapeHtml(resumeCountry.name)}</h2>
        <p class="qt-resume-coords">${escapeHtml(resumeFact?.capital || resumeCountry.region)} · ${escapeHtml(formatCoordinates(resumeCountry.lon, resumeCountry.lat))}</p>
        <div class="qt-resume-dots" aria-label="${resumeStars} dari ${TOTAL_STOPS} bintang selesai">
          ${Array.from({ length: TOTAL_STOPS }, (_, i) => `<i class="${i < resumeStars ? 'is-lit' : ''}"></i>`).join('')}
        </div>
        <div class="qt-resume-actions">
          <button type="button" class="qt-resume-go" data-qt-enter-country="${resumeCountry.id}">
            <span>${resumeStars === TOTAL_STOPS ? `Lihat Jalur ${TOTAL_STOPS}/${TOTAL_STOPS}` : `Lanjut Pos ${padPos(resumeNextStop)}`}</span>${QUEST_SVG.arrowR}
          </button>
          <button type="button" class="qt-resume-shuffle" data-qt-roulette>${QUEST_SVG.shuffle}<span>Pilihkan</span></button>
        </div>
      </div>
    </article>` : ''}
  </section>`;
}

function renderLobbyGrid(filtered, store, lobbyQuery) {
  if (!filtered.length) return `<p class="qt-lobby-empty">Tidak ditemukan negara dengan kata kunci "${escapeHtml(lobbyQuery)}".</p>`;
  return filtered.map((c, idx) => {
    const fact = ASIA_FACTS[c.id];
    const stars = getCountryStars(store, c.id).length;
    const isStamped = store.conquered.includes(c.id) || stars === TOTAL_STOPS;
    const isFlagship = Boolean(BESPOKE_ETIQUETTE[c.id]);
    return `<button type="button" class="qt-stamp-tile ${isStamped ? 'is-stamped' : ''}" style="--tile-delay:${Math.min(idx, 10) * 20}ms" data-qt-enter-country="${c.id}">
      <div class="qt-stamp-head"><span class="qt-stamp-iso">${escapeHtml(c.id)}</span><span>${escapeHtml(formatCoordinates(c.lon, c.lat))}</span></div>
      <div class="qt-tile-photo">
        <img src="${escapeHtml(getCountryPhoto(c.id))}" alt="${escapeHtml(c.name)}" width="320" height="190" loading="lazy" decoding="async" />
        ${isStamped ? `<span class="qt-badge-stamp">${QUEST_SVG.check} Tercap</span>` : isFlagship ? '<span class="qt-badge-flagship" title="Memuat skenario etika khusus negara ini">Etika Khas</span>' : ''}
      </div>
      <div class="qt-tile-copy">
        <div class="qt-tile-top"><h3>${escapeHtml(c.name)}</h3><span class="qt-tile-region">${escapeHtml(c.region.replace('Asia ', ''))}</span></div>
        <p>${escapeHtml(fact?.capital || '')} · ${escapeHtml(fact?.language || '')}</p>
      </div>
      <div class="qt-stamp-foot">
        <span class="qt-star-dots" aria-label="${stars} dari ${TOTAL_STOPS} bintang">${Array.from({ length: TOTAL_STOPS }, (_, i) => `<i class="${i < stars ? 'is-lit' : ''}"></i>`).join('')}</span>
        <span class="qt-stamp-status">${isStamped ? 'Paspor tercap' : `${stars}/${TOTAL_STOPS} pos`}</span>
      </div>
    </button>`;
  }).join('');
}

export function renderLobbyView({ state, pool, store, todayDone, atlasSelectedId }) {
  const q = state.lobbyQuery.trim().toLowerCase();
  const totalStarsEarned = pool.reduce((sum, c) => sum + getCountryStars(store, c.id).length, 0);
  const stampedCount = store.conquered.length;
  const tier = computeQuestTierRank(store);
  const isTimed = Boolean(store.rankedMode);
  const filtered = pool.filter(c => {
    if (state.lobbyRegion !== 'Semua' && c.region !== state.lobbyRegion) return false;
    if (!q) return true;
    const fact = ASIA_FACTS[c.id];
    return c.name.toLowerCase().includes(q) || (fact?.capital || '').toLowerCase().includes(q)
      || (fact?.language || '').toLowerCase().includes(q) || c.id.toLowerCase().includes(q) || c.region.toLowerCase().includes(q);
  });

  return `<div class="qt-lobby">
    <header class="qt-hud-strip" id="qt-lobby-masthead">
      <div class="qt-hud-title-group">
        <span class="qt-hud-kicker"><span class="qt-hud-kicker-num is-tier-${tier.id}">${QUEST_SVG.trophy} Tier ${escapeHtml(tier.label)}</span><span>Balai Ekspedisi · 48 Negara Asia</span></span>
        <h1>Quest Ekspedisi <em>Asia</em></h1>
        <p class="qt-hud-telemetry">
          <span><strong>${stampedCount}</strong>/48 negara ditaklukkan</span><span class="qt-sep" aria-hidden="true">·</span>
          <span><strong>${totalStarsEarned}</strong> bintang</span><span class="qt-sep" aria-hidden="true">·</span>
          <span>Akurasi <strong>${tier.accuracyPct}%</strong></span><span class="qt-sep" aria-hidden="true">·</span>
          <span class="${todayDone >= DAILY_QUEST_GOAL ? 'qt-daily-met' : ''}">Target hari ini <strong>${todayDone}/${DAILY_QUEST_GOAL}</strong> pos</span>
        </p>
        <div class="qt-tier-bar-wrap" aria-label="Progres menuju tier berikutnya">
          <div class="qt-tier-bar"><i style="width:${tier.progressPct}%"></i></div>
          <small>${escapeHtml(tier.nextHint)}${tier.bestCombo >= 2 ? ` · Kombo terbaik ${tier.bestCombo}` : ''}</small>
        </div>
      </div>
      <div class="qt-masthead-right">
        <div class="qt-mode-toggle" role="group" aria-label="Mode tantangan waktu Quest">
          <button type="button" class="qt-mode-btn${!isTimed ? ' is-active' : ''}" data-qt-toggle-timed="casual" aria-pressed="${!isTimed ? 'true' : 'false'}">Santai</button>
          <button type="button" class="qt-mode-btn${isTimed ? ' is-active' : ''}" data-qt-toggle-timed="timed" aria-pressed="${isTimed ? 'true' : 'false'}">${QUEST_SVG.timer}<span>20d (+${RANKED_TIMER_BONUS_XP} XP)</span></button>
        </div>
        <button type="button" class="atlas-guide-btn qt-guide-btn" id="qt-nara-guide" data-qt-guide aria-label="Buka Panduan Nara untuk Quest">
          <img src="/landing/media/nara-wave.webp" alt="" width="22" height="22" aria-hidden="true"><span>Panduan Nara</span>
        </button>
        <button type="button" class="qt-roulette-editorial" id="qt-roulette-btn" data-qt-roulette>${QUEST_SVG.shuffle}<span>Acak Negara</span></button>
      </div>
    </header>
    ${renderLobbyDispatch({ pool, store, atlasSelectedId })}
    <div class="qt-index-bar">
      <nav class="qt-region-tabs" role="tablist" aria-label="Filter kawasan Asia">
        ${REGION_FILTERS.map(reg => {
          const inReg = reg === 'Semua' ? pool : pool.filter(c => c.region === reg);
          const count = inReg.length;
          const stampedInReg = inReg.filter(c => store.conquered.includes(c.id)).length;
          const mastered = count > 0 && stampedInReg === count;
          const pillText = reg === 'Semua' ? `${count}` : stampedInReg > 0 ? `${stampedInReg}/${count}` : `${count}`;
          return `<button type="button" class="qt-region-tab ${state.lobbyRegion === reg ? 'is-active' : ''} ${mastered ? 'is-mastered' : ''}" data-qt-lobby-region="${escapeHtml(reg)}" title="${reg === 'Semua' ? `${stampedCount} dari ${count} negara ditaklukkan` : `${reg}: ${stampedInReg} dari ${count} negara ditaklukkan`}">
            ${mastered ? QUEST_SVG.check : ''}${escapeHtml(reg === 'Semua' ? 'Semua' : reg.replace('Asia ', ''))}<span>${pillText}</span>
          </button>`;
        }).join('')}
      </nav>
      <label class="qt-inline-search">${QUEST_SVG.search}<input type="search" value="${escapeHtml(state.lobbyQuery)}" placeholder="Cari negara atau ISO…" data-qt-lobby-search autocomplete="off" /></label>
    </div>
    <div class="qt-atlas-grid" id="qt-atlas-grid">${renderLobbyGrid(filtered, store, state.lobbyQuery)}</div>
  </div>`;
}

export function renderArrivalView(country, store) {
  const fact = ASIA_FACTS[country.id];
  const starsCount = getCountryStars(store, country.id).length;
  const bespoke = BESPOKE_ETIQUETTE[country.id];
  const hostLine = bespoke
    ? `Selamat datang di ${fact?.capital || country.name} — ${bespoke.host.split('·')[0].trim()} menunggu di Pos 03 untuk praktik etika langsung.`
    : `Selamat datang di ${fact?.capital || country.name}. Pelajari materi lengkap dan tuntaskan ${TOTAL_STOPS} pos pohon ekspedisi untuk mengesahkan cap paspor ${country.name}.`;

  return `<div class="qt-arrival-wrap">
    <svg class="qt-arrival-orbit" viewBox="0 0 560 560" fill="none" aria-hidden="true">
      <circle cx="280" cy="280" r="248" stroke="currentColor" stroke-width="1" stroke-dasharray="4 8" opacity=".45" />
      <circle cx="280" cy="280" r="198" stroke="currentColor" stroke-width="1" opacity=".25" />
      <path d="M280 18v24M280 518v24M18 280h24M518 280h24" stroke="currentColor" stroke-width="1.3" opacity=".45" />
    </svg>
    <div class="qt-arrival-topbar"><button type="button" class="qt-back-btn" data-qt-go-lobby>${QUEST_SVG.back}<span>Balai Ekspedisi</span></button></div>
    <article class="qt-arrival-card" role="region" aria-label="Tiba di ${escapeHtml(country.name)}">
      <div class="qt-arrival-media">
        <img src="${escapeHtml(getCountryPhoto(country.id))}" alt="${escapeHtml(country.name)}" width="520" height="420" decoding="async" />
        <div class="qt-arrival-scrim"></div>
        <span class="qt-arrival-coord-pill">${escapeHtml(country.id)} · ${escapeHtml(formatCoordinates(country.lon, country.lat))}</span>
        <span class="qt-arrival-stamp" aria-hidden="true">TIBA · ${escapeHtml(country.id)}</span>
        <div class="qt-arrival-photo-foot"><small>${escapeHtml(country.region)}</small><strong>${escapeHtml(fact?.capital || country.name)}</strong></div>
      </div>
      <div class="qt-arrival-body">
        <span class="qt-arrival-kicker qt-stagger-1">Tiba di tujuan ekspedisi · ${starsCount}/${TOTAL_STOPS} bintang</span>
        <h1 class="qt-stagger-2">${escapeHtml(country.name)}</h1>
        <div class="qt-arrival-greeting qt-stagger-3">
          <div><strong>${escapeHtml(fact?.script || 'Halo')}</strong><small>${escapeHtml(fact?.reading || '')} — "${escapeHtml(fact?.meaning || 'Selamat datang')}" (${escapeHtml(fact?.language || '')})</small></div>
          <button type="button" class="qt-arrival-speak-btn" data-qt-arrival-speak aria-label="Dengarkan sapaan ${escapeHtml(country.name)}" title="Dengarkan sapaan">${QUEST_SVG.play}</button>
        </div>
        <p class="qt-arrival-host qt-stagger-4">${escapeHtml(hostLine)}</p>
        <div class="qt-arrival-actions qt-stagger-5">
          <span class="qt-arrival-hint">Enter untuk lanjut · Esc untuk kembali</span>
          <button type="button" class="qt-btn-primary" data-qt-enter-trail><span>Buka Peta Jalur</span>${QUEST_SVG.arrowR}</button>
        </div>
      </div>
    </article>
  </div>`;
}

function renderDossierBody({ dossierTab, country, fact, basics, subjects, neighborNames }) {
  const geoSub = subjects.find(s => s.id === 'geografi');
  const placeSub = subjects.find(s => s.id === 'tempat');
  const cultureSub = subjects.find(s => s.id === 'budaya');
  const phraseSub = subjects.find(s => s.id === 'frasa');

  if (dossierTab === 'geo') {
    const extraFacts = (geoSub?.facts || []).filter(f => !/^(ibu\s*kota|kawasan|bahasa)$/i.test(String(f.label || '').trim()));
    return `<p class="qt-dossier-lead">${escapeHtml(basics?.summary || fact?.summary || '')}</p>
      <div class="qt-study-facts">
        <div><small>Ibu kota</small><strong>${escapeHtml(fact?.capital || '')}</strong></div>
        <div><small>Kawasan PBB</small><strong>${escapeHtml(country.region)}</strong></div>
        <div><small>Bahasa</small><strong>${escapeHtml(fact?.language || '')}</strong></div>
        ${extraFacts.map(f => `<div><small>${escapeHtml(f.label)}</small><strong>${escapeHtml(f.value)}</strong></div>`).join('')}
      </div>
      ${neighborNames.length ? `<p class="qt-study-note"><strong>Tetangga Asia:</strong> ${escapeHtml(neighborNames.join(' · '))}</p>` : ''}`;
  }
  if (dossierTab === 'lang') {
    const p2 = phraseSub?.phrase;
    return `<div class="qt-study-phrase-row">
        <div><small>Sapaan utama (${escapeHtml(fact?.language || '')})</small><strong>${escapeHtml(fact?.script || '')} · ${escapeHtml(fact?.reading || '')}</strong><span>"${escapeHtml(fact?.meaning || '')}"</span></div>
        <button type="button" class="qt-arrival-speak-btn" data-qt-dossier-speak="${escapeHtml(fact?.script || '')}" data-qt-dossier-lang="${escapeHtml(fact?.lang || 'en-US')}" aria-label="Dengarkan sapaan utama">${QUEST_SVG.play}</button>
      </div>
      ${p2?.reading ? `<div class="qt-study-phrase-row">
        <div><small>${escapeHtml(phraseSub?.title || 'Frasa percakapan')}</small><strong>${escapeHtml(p2.script || p2.reading)} · ${escapeHtml(p2.reading)}</strong><span>"${escapeHtml(p2.meaning || '')}"</span></div>
        <button type="button" class="qt-arrival-speak-btn" data-qt-dossier-speak="${escapeHtml(p2.script || p2.reading)}" data-qt-dossier-lang="${escapeHtml(p2.lang || fact?.lang || 'en-US')}" aria-label="Dengarkan frasa kedua">${QUEST_SVG.play}</button>
      </div>` : ''}
      ${phraseSub?.body ? `<p class="qt-dossier-para">${escapeHtml(phraseSub.body)}</p>` : ''}
      <div class="qt-dossier-etiquette"><small>Etika Tamu Lokal</small><p>${escapeHtml(fact?.etiquette || '')}</p></div>`;
  }
  return `${placeSub ? `<div class="qt-dossier-story"><small>Destinasi · ${escapeHtml(placeSub.location?.name || fact?.capital || '')}</small><h4>${escapeHtml(placeSub.title || '')}</h4><p>${escapeHtml(placeSub.body || '')}</p></div>` : ''}
    ${cultureSub ? `<div class="qt-dossier-story"><small>Praktik Budaya${cultureSub.source?.name ? ` · ${escapeHtml(cultureSub.source.name)}` : ''}</small><h4>${escapeHtml(cultureSub.title || '')}</h4><p>${escapeHtml(cultureSub.body || '')}</p></div>` : ''}
    ${!placeSub && !cultureSub ? `<p class="qt-dossier-para">${escapeHtml(fact?.summary || 'Memuat materi lengkap negara...')}</p>` : ''}`;
}

function renderTrailNodes({ stops, themePoints, doneStars, maxUnlocked, bossOpen, selectedStopIdx }) {
  return stops.map((stop, idx) => {
    const pt = themePoints[idx] || PANORAMA_POINTS[idx];
    const isDone = doneStars.includes(idx);
    const isLocked = idx > maxUnlocked || (idx === BOSS_STOP_IDX && !bossOpen);
    const isSelected = selectedStopIdx === idx;
    const tierCls = pt.tier === 'seal' ? 'is-seal' : pt.tier === 'root' ? 'is-root' : pt.tier === 'deep' ? 'is-deep' : 'is-branch';
    const shortSub = isLocked
      ? `Selesaikan Pos ${padPos(Math.min(idx, maxUnlocked + 1))}`
      : idx === BOSS_STOP_IDX ? `Terbuka · +${XP_COUNTRY_BONUS} XP` : pt.branch;
    return `<button type="button" class="qt-tree-node qt-tree-node--h qt-tree-node--pan ${tierCls} ${isDone ? 'is-done' : ''} ${isLocked ? 'is-locked is-clouded' : ''} ${isSelected ? 'is-selected' : ''}"
      style="left:${pt.x}px; top:${(pt.y / PANORAMA_H) * 100}%; --node-delay:${idx * 35}ms;" data-qt-node="${idx}"
      aria-label="Pos ${stop.num}: ${escapeHtml(stop.title)} (${isLocked ? 'Tertutup awan' : isDone ? 'Selesai' : 'Siap dimainkan'})">
      <span class="qt-node-ring" aria-hidden="true"></span>
      <span class="qt-node-medal qt-node-medal--vector"><span class="qt-node-icon">${isLocked ? QUEST_SVG.lock : isDone ? QUEST_SVG.check : stop.icon}</span></span>
      <span class="qt-node-badge">${isDone ? QUEST_SVG.star : isLocked ? QUEST_SVG.lock : stop.num}</span>
      <span class="qt-tree-caption"><strong>${isLocked ? `Pos ${stop.num} · Tertutup Awan` : escapeHtml(stop.title)}</strong><small>${escapeHtml(shortSub)}</small></span>
    </button>`;
  }).join('');
}

function renderMaterialDrawer({ country, fact, activeStop, activeDone, activeLocked, studyBrief, dossierTab, dossierBodyHtml }) {
  const profileHref = `/profil/${encodeURIComponent(countrySlug(country.name))}`;
  return `<div class="qt-drawer-backdrop" data-qt-close-materials></div>
    <aside class="qt-material-drawer" role="dialog" aria-modal="true" aria-label="Materi Pos dan Dossier Lengkap ${escapeHtml(country.name)}">
      <header class="qt-drawer-head">
        <div><span class="qt-dossier-kicker">Bekal Pos ${activeStop.num} & Dossier Lengkap · ${escapeHtml(country.name)}</span><h2>${escapeHtml(activeStop.title)} · ${escapeHtml(fact?.capital || country.name)}</h2></div>
        <button type="button" class="qt-icon-btn" data-qt-close-materials aria-label="Tutup panel materi">${QUEST_SVG.close}</button>
      </header>
      <div class="qt-drawer-body">
        <div class="qt-study-box" data-qt-study-box>
          <span class="qt-study-kicker" data-qt-study-title>${escapeHtml(studyBrief.studyTitle)}</span>
          <div class="qt-study-content" data-qt-study-content>${studyBrief.studyHtml}</div>
        </div>
        <section class="qt-dossier-card qt-dossier-card--drawer" aria-label="Dossier materi lengkap ${escapeHtml(country.name)}">
          <div class="qt-dossier-head">
            <div><span class="qt-dossier-kicker">Arsip Ekspedisi · ${escapeHtml(country.name)}</span><h3>Dossier Ekspedisi ${escapeHtml(fact?.capital || country.name)}</h3></div>
            <div class="qt-dossier-tabs" role="tablist" aria-label="Kategori materi negara">
              <button type="button" role="tab" class="qt-dossier-tab ${dossierTab === 'geo' ? 'is-active' : ''}" data-qt-dossier-tab="geo" aria-selected="${dossierTab === 'geo'}">Geografi & Fakta</button>
              <button type="button" role="tab" class="qt-dossier-tab ${dossierTab === 'lang' ? 'is-active' : ''}" data-qt-dossier-tab="lang" aria-selected="${dossierTab === 'lang'}">Bahasa & Etika</button>
              <button type="button" role="tab" class="qt-dossier-tab ${dossierTab === 'culture' ? 'is-active' : ''}" data-qt-dossier-tab="culture" aria-selected="${dossierTab === 'culture'}">Tempat & Budaya</button>
            </div>
          </div>
          <div class="qt-dossier-body">${dossierBodyHtml}</div>
        </section>
      </div>
      <footer class="qt-drawer-foot">
        <a class="qt-briefing-link" href="${profileHref}" target="_blank" rel="noopener">Profil Lengkap ${escapeHtml(country.name)} ↗</a>
        <button type="button" class="qt-btn-primary" data-qt-play-stop="${activeStop.idx}" ${activeLocked ? 'disabled' : ''}>
          <span>${activeLocked ? `Selesaikan ${BOSS_STOP_IDX} Pos Dulu` : activeDone ? `Ulangi Pos ${activeStop.num}` : `Mulai Pos ${activeStop.num}`}</span>
          ${activeLocked ? QUEST_SVG.lock : QUEST_SVG.arrowR}
        </button>
      </footer>
    </aside>`;
}

export function renderTrailView({ state, country, store, pool, caches, onOpenBasics }) {
  const stops = buildCountryStops(country, caches);
  const doneStars = getCountryStars(store, country.id);
  const starsCount = doneStars.length;
  const bossOpen = isBossUnlocked(doneStars);
  const maxUnlocked = getMaxUnlockedStopIdx(doneStars);
  if (state.selectedStopIdx > maxUnlocked) state.selectedStopIdx = maxUnlocked;
  const isStamped = store.conquered.includes(country.id) || starsCount === TOTAL_STOPS;
  const rankLabel = COUNTRY_RANKS[Math.min(COUNTRY_RANKS.length - 1, starsCount)];
  const activeStop = stops[state.selectedStopIdx] || stops[0];
  const activeDone = doneStars.includes(activeStop.idx);
  const activeLocked = activeStop.idx > maxUnlocked || (activeStop.idx === BOSS_STOP_IDX && !bossOpen);
  const fact = ASIA_FACTS[country.id];
  const basics = caches.basicsDataCache.get(country.id);
  const subjects = Array.isArray(basics?.subjects) ? basics.subjects : [];
  const neighborNames = (fact?.neighbors || []).map(id => pool.find(c => c.id === id)?.name).filter(Boolean);
  const studyBrief = buildStopStudyBrief({ stopIdx: activeStop.idx, country, doneStars, pool, caches });
  const treeKey = `${country.id}:${starsCount}`;
  const treeSettled = state.treeAnimatedKey === treeKey;
  state.treeAnimatedKey = treeKey;
  const dossierTab = state.dossierTab || 'geo';
  const dossierBodyHtml = renderDossierBody({ dossierTab, country, fact, basics, subjects, neighborNames });
  const themeId = getCountrySceneryTheme(country.id, country.region);
  const themePoints = getThemePanoramaPoints(themeId);
  const hintCopy = state.lockedNotice
    ? escapeHtml(state.lockedNotice)
    : maxUnlocked === 0
      ? 'Tahap 1 terbuka · Selesaikan Pos 01 untuk menyibak awan menuju Pos 02'
      : maxUnlocked >= BOSS_STOP_IDX && starsCount === TOTAL_STOPS
        ? `Seluruh ${TOTAL_STOPS} pos terbuka · Geser kiri–kanan untuk menelusuri peta negara`
        : `Pos 01–${padPos(maxUnlocked + 1)} terbuka · Selesaikan Pos ${padPos(maxUnlocked + 1)} untuk menyibak awan berikutnya`;

  const bestSec = store?.bestTimes?.[country.id]?.[activeStop.idx];
  const bestBadgeHtml = Number.isFinite(bestSec)
    ? `<span class="qt-dock-best" title="Rekor waktu tercepat pos ini">${QUEST_SVG.timer} ${formatClockSec(bestSec)}</span>`
    : '';
  return `<div class="qt-trail-panorama-wrap">
    <section class="qt-panorama-card qt-panorama-theme-${themeId}" aria-label="Peta Rute Ekspedisi ${TOTAL_STOPS} Pos ${escapeHtml(country.name)}">
      <div class="qt-panorama-head">
        <div class="qt-panorama-identity">
          <div class="qt-panorama-thumb">
            <img src="${escapeHtml(getCountryPhoto(country.id))}" alt="${escapeHtml(country.name)}" width="40" height="40" decoding="async" />
            ${isStamped ? `<span class="qt-banner-stamp" title="Paspor tercap">${QUEST_SVG.check}</span>` : ''}
          </div>
          <div class="qt-panorama-title-group">
            <div class="qt-panorama-title-row">
              <h1>Jelajah ${escapeHtml(country.name)}</h1><span class="qt-stamp-iso">${escapeHtml(country.id)}</span>
              <span class="qt-panorama-meta">${escapeHtml(country.region)} · <strong>${escapeHtml(rankLabel)}</strong> · ${escapeHtml(formatCoordinates(country.lon, country.lat))}</span>
            </div>
            <div class="qt-panorama-subrow">
              <div class="qt-stars-row qt-stars-row--compact" aria-label="${starsCount} dari ${TOTAL_STOPS} bintang">
                ${Array.from({ length: TOTAL_STOPS }, (_, i) => `<span class="qt-star ${i < starsCount ? 'is-earned' : ''}">${i < starsCount ? QUEST_SVG.star : QUEST_SVG.starOutline}</span>`).join('')}
                <span class="qt-stars-num">${starsCount}/${TOTAL_STOPS} Pos</span>
              </div>
              <span class="qt-panorama-scenery-tag">${escapeHtml(getSceneryThemeLabel(themeId))}</span>
            </div>
          </div>
        </div>
        <div class="qt-panorama-head-right">
          ${typeof onOpenBasics === 'function' ? `<button type="button" class="qt-banner-basics qt-banner-basics--compact" data-qt-basics="${country.id}">${QUEST_SVG.book}<span>Bacaan Dasar</span></button>` : ''}
          <svg class="qt-trail-compass-rose qt-trail-compass-rose--inline" viewBox="0 0 48 48" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">
            <circle cx="24" cy="24" r="18" stroke-dasharray="2 3"/><path d="M24 3v42M3 24h42"/><polygon points="24,8 27,24 24,21 21,24" fill="currentColor" stroke="none"/>
          </svg>
        </div>
      </div>
      <div class="qt-panorama-viewport qt-pan-viewport" data-qt-route-host>
        <canvas class="qt-pan-map-canvas" data-qt-map-canvas aria-hidden="true"></canvas>
        <div class="qt-pan-scroll" data-qt-pan-scroll>
          <div class="qt-pan-world ${treeSettled ? 'is-settled' : ''}" data-qt-pan-world style="width:${PANORAMA_W}px;">
            ${buildPanoramicRoadsSvg(doneStars, state.selectedStopIdx)}${buildRoadCruiserHtml()}
            ${renderTrailNodes({ stops, themePoints, doneStars, maxUnlocked, bossOpen, selectedStopIdx: state.selectedStopIdx })}
          </div>
        </div>
        <canvas class="qt-pan-cloud-canvas" data-qt-cloud-canvas aria-hidden="true"></canvas>
        <button type="button" class="qt-pan-arrow qt-pan-arrow--left" data-qt-pan-dir="-1" aria-label="Geser peta ke kiri">${QUEST_SVG.back}</button>
        <button type="button" class="qt-pan-arrow qt-pan-arrow--right" data-qt-pan-dir="1" aria-label="Geser peta ke kanan">${QUEST_SVG.arrowR}</button>
        <div class="qt-pan-scale" data-qt-map-scale aria-hidden="true">
          <span class="qt-pan-north" title="Arah Utara Sebenarnya">
            <svg data-qt-north-needle viewBox="0 0 24 24" width="20" height="20" fill="none">
              <circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.2" opacity=".42"/>
              <polygon points="12,3.5 14.8,12 12,10.3 9.2,12" fill="#c96b28"/><polygon points="12,20.5 14.8,12 12,13.7 9.2,12" fill="currentColor" opacity=".35"/>
            </svg><span>U</span>
          </span>
          <span class="qt-pan-scale-rule"><i data-qt-scale-bar></i><small data-qt-scale-label>100 km</small></span>
        </div>
        <div class="qt-pan-hint" aria-hidden="true"><span>${hintCopy}</span></div>
      </div>
    </section>
    <footer class="qt-panorama-dock" aria-label="Panel kendali pos terpilih">
      <div class="qt-dock-left">
        <img class="qt-dock-nara" src="${isStamped ? '/landing/media/nara-stamp.webp' : '/landing/media/nara-map.webp'}" alt="Nara" width="40" height="40" />
        <div class="qt-dock-thumb"><img data-qt-brief-img src="${escapeHtml(activeStop.photo)}" alt="${escapeHtml(activeStop.title)}" width="54" height="44" decoding="async" /></div>
        <div class="qt-dock-info">
          <div class="qt-dock-kicker-row">
            <span class="qt-dock-step" data-qt-brief-step>Pos ${activeStop.num} dari ${padPos(TOTAL_STOPS)} · ${escapeHtml(PANORAMA_POINTS[activeStop.idx]?.branch || '')}</span>
            <span class="qt-dock-xp" data-qt-brief-badge>${activeLocked ? 'Terkunci' : activeDone ? 'Bintang diraih' : `+${activeStop.xp} XP`}</span>
            ${bestBadgeHtml}
          </div>
          <div class="qt-dock-title-row">
            <strong data-qt-brief-title>${escapeHtml(activeStop.title)}</strong><span class="qt-dock-sep" aria-hidden="true">·</span><p data-qt-brief-desc>${escapeHtml(studyBrief.desc)}</p>
          </div>
        </div>
      </div>
      <div class="qt-dock-actions">
        <button type="button" class="qt-btn-secondary qt-dock-study-btn" data-qt-open-materials>${QUEST_SVG.book}<span>Materi & Dossier</span></button>
        <button type="button" class="qt-btn-primary qt-dock-play-btn" data-qt-play-stop="${activeStop.idx}" ${activeLocked ? 'disabled' : ''}>
          <span>${activeLocked ? `Selesaikan ${BOSS_STOP_IDX} Pos Dulu` : activeDone ? `Ulangi Pos ${activeStop.num}` : `Mulai Pos ${activeStop.num}`}</span>
          ${activeLocked ? QUEST_SVG.lock : QUEST_SVG.arrowR}
        </button>
        ${starsCount === TOTAL_STOPS ? `<button type="button" class="qt-btn-secondary qt-dock-next-btn" data-qt-roulette title="Pilih negara berikutnya">${QUEST_SVG.shuffle}<span>Acak Lagi</span></button>` : ''}
      </div>
    </footer>
    ${state.materialDrawerOpen ? renderMaterialDrawer({ country, fact, activeStop, activeDone, activeLocked, studyBrief, dossierTab, dossierBodyHtml }) : ''}
  </div>`;
}

export function renderCelebrationModal(celebrationModal, onOpenCountryInAtlas) {
  const c = celebrationModal;
  if (!c) return '';
  return `<div class="qt-picker-backdrop" data-qt-close-celebration>
    <div class="qt-celebrate-card" role="dialog" aria-modal="true" aria-label="Paspor ${escapeHtml(c.countryName)} tercap">
      <div class="qt-celebrate-media">
        <img src="${escapeHtml(getCountryPhoto(c.countryId))}" alt="${escapeHtml(c.countryName)}" width="440" height="220" decoding="async" />
        <div class="qt-stage-scrim"></div>
        <div class="qt-wax-seal" aria-label="Stempel tercap"><span>TERCAP</span><small>+${c.xp} XP</small></div>
        <div class="qt-burst-layer" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--bi:${i}"></i>`).join('')}</div>
      </div>
      <div class="qt-celebrate-body">
        <div class="qt-celebrate-nara">
          <img src="/landing/media/nara-stamp.webp" alt="Nara" width="58" height="58" />
          <div><p class="qt-picker-eyebrow">PASPOR NEGARA RESMI TERCAP</p><h2>${escapeHtml(c.rank)} · ${escapeHtml(c.countryName)}</h2></div>
        </div>
        <div class="qt-celebrate-stars">
          ${Array.from({ length: TOTAL_STOPS }, () => `<span class="qt-star is-earned">${QUEST_SVG.star}</span>`).join('')}
          <strong>${c.starsCount}/${TOTAL_STOPS} Bintang Lengkap</strong>
        </div>
        <div class="qt-celebrate-report">
          <span><strong>${c.flawlessCount || 0}/${TOTAL_STOPS}</strong> Pos Sempurna</span><span class="qt-sep" aria-hidden="true">·</span>
          <span><strong>+${c.xp} XP</strong> Total Cap</span>
          ${c.flawlessBoss ? '<span class="qt-sep" aria-hidden="true">·</span><span class="qt-report-perfect">Ujian Tanpa Salah!</span>' : ''}
        </div>
        <p class="qt-celebrate-copy">Semua ${TOTAL_STOPS} pos pohon ekspedisi ${escapeHtml(c.countryName)} telah tuntas! Pin medali emas kini aktif di Atlas 3D dan paspormu.</p>
        <div class="qt-celebrate-actions">
          ${typeof onOpenCountryInAtlas === 'function' ? `<button type="button" class="qt-btn-primary" data-qt-view-atlas="${c.countryId}">${QUEST_SVG.globe}<span>Lihat di Atlas 3D</span></button>` : ''}
          <button type="button" class="${typeof onOpenCountryInAtlas === 'function' ? 'qt-btn-secondary' : 'qt-btn-primary'}" data-qt-roulette>${QUEST_SVG.shuffle}<span>Negara Berikutnya</span></button>
          <button type="button" class="qt-btn-secondary" data-qt-go-lobby><span>Semua 48 Negara</span></button>
        </div>
      </div>
    </div>
  </div>`;
}

export function renderPicker({ state, pool, store }) {
  if (!state.pickerOpen) return '';
  const q = state.pickerQuery.trim().toLowerCase();
  const filtered = pool.filter(c => {
    if (state.pickerRegion !== 'Semua' && c.region !== state.pickerRegion) return false;
    if (!q) return true;
    const fact = ASIA_FACTS[c.id];
    return c.name.toLowerCase().includes(q) || (fact?.capital || '').toLowerCase().includes(q) || c.region.toLowerCase().includes(q);
  });
  return `<div class="qt-picker-backdrop" data-qt-close-picker>
    <div class="qt-picker" role="dialog" aria-modal="true" aria-label="Pilih jalur negara Quest">
      <div class="qt-picker-head">
        <div><p class="qt-picker-eyebrow">48 negara Asia · Pohon rute ${TOTAL_STOPS} pos per negara</p><h2>Pilih negara tujuanmu</h2></div>
        <button type="button" class="qt-icon-btn" data-qt-close-picker aria-label="Tutup pemilih negara">${QUEST_SVG.close}</button>
      </div>
      <div class="qt-picker-controls">
        <label class="qt-search">${QUEST_SVG.search}<input type="search" value="${escapeHtml(state.pickerQuery)}" placeholder="Cari negara atau ibu kota..." data-qt-search autocomplete="off" /></label>
        <div class="qt-region-pills">
          ${REGION_FILTERS.map(reg => `<button type="button" class="qt-region-pill ${state.pickerRegion === reg ? 'is-active' : ''}" data-qt-region="${escapeHtml(reg)}">${escapeHtml(reg === 'Semua' ? 'Semua' : reg.replace('Asia ', ''))}</button>`).join('')}
        </div>
      </div>
      <div class="qt-country-grid">
        ${filtered.length ? filtered.map(c => {
          const fact = ASIA_FACTS[c.id];
          const starsCount = getCountryStars(store, c.id).length;
          return `<button type="button" class="qt-country-item ${c.id === state.countryId ? 'is-active' : ''}" data-qt-pick-country="${c.id}">
            <img src="${escapeHtml(getCountryPhoto(c.id))}" alt="" loading="lazy" width="42" height="42" />
            <span class="qt-country-meta"><strong>${escapeHtml(c.name)}</strong><small>${escapeHtml(fact?.capital || c.region)}</small></span>
            <span class="qt-country-stars ${starsCount === TOTAL_STOPS ? 'is-full' : ''}">${QUEST_SVG.star}<span>${starsCount}/${TOTAL_STOPS}</span></span>
          </button>`;
        }).join('') : `<p class="qt-picker-empty">Tidak ada negara yang cocok dengan "${escapeHtml(state.pickerQuery)}".</p>`}
      </div>
    </div>
  </div>`;
}
