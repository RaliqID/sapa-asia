import { ASIA_FACTS, getCountryPhoto } from './asia-facts.mjs';
import { mountAtlas2D } from './atlas-2d.mjs';
import { animateOdometer } from './quest-tactile.mjs';
import { QUEST_SVG, TOTAL_STOPS, compassBearing, escapeHtml, getCountryStars, haversineKm } from './quest-data.mjs';

export function spawnXpFloat(xpAmount, label = '') {
  if (!xpAmount || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = document.createElement('div');
  el.className = 'qt-xp-float';
  el.setAttribute('aria-hidden', 'true');
  el.textContent = label ? `+${xpAmount} XP · ${label}` : `+${xpAmount} XP`;
  document.body.appendChild(el);
  window.setTimeout(() => el.remove(), 1450);
}

export function spawnMapRipple(canvas, x, y, kind = 'good') {
  const parent = canvas?.parentElement;
  if (!parent || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ripple = document.createElement('span');
  ripple.className = `qt-map-ripple is-${kind}`;
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  ripple.setAttribute('aria-hidden', 'true');
  parent.appendChild(ripple);
  window.setTimeout(() => ripple.remove(), 680);
}

function syncRadarHud(root, { selectors, model, solvedHtml, wrongHtml, prevKm }) {
  const hud = root.querySelector(selectors.hud);
  const copy = root.querySelector(selectors.copy);
  const needle = root.querySelector(selectors.needle);
  const odo = root.querySelector(selectors.odo);
  const revealBtn = root.querySelector(selectors.reveal);
  const footer = root.querySelector(selectors.footer);

  if (hud) hud.className = `qt-radar-hud ${model.solved ? 'is-good' : model.lastWrong ? 'is-warn' : ''}`;
  if (copy) {
    if (model.solved) copy.innerHTML = solvedHtml;
    else if (model.lastWrong) copy.innerHTML = wrongHtml(model.lastWrong);
  }
  if (needle) {
    if (model.solved) {
      needle.innerHTML = QUEST_SVG.check;
      needle.style.transform = 'rotate(0deg)';
    } else if (model.lastWrong) {
      needle.innerHTML = QUEST_SVG.compass;
      needle.style.transform = `rotate(${model.lastWrong.bearing.angle}deg)`;
    }
  }
  if (odo) {
    if (model.solved) animateOdometer(odo, prevKm, 0, 500);
    else if (model.lastWrong) animateOdometer(odo, prevKm, model.lastWrong.km, 460);
  }
  if (revealBtn) revealBtn.hidden = !(model.attempts >= 2 && !model.solved);
  if (footer) footer.hidden = !model.solved;
}

export function mountRadarMap(root, {
  canvasSelector, country, pool, model, selectors, sfx,
  solvedHtml, wrongHtml, onSolved, onWrong, onReveal, bindControls,
}) {
  const canvas = root.querySelector(canvasSelector);
  if (!canvas) return () => undefined;
  const byId = new Map(pool.map(c => [c.id, c]));
  let cancelled = false;
  let instance = null;
  let lastClickPos = null;

  canvas.addEventListener('pointerup', event => {
    const rect = canvas.getBoundingClientRect();
    lastClickPos = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });

  const refreshHud = prevKm => syncRadarHud(root, { selectors, model, solvedHtml, wrongHtml, prevKm });

  const solveTarget = (prevKm, distanceLabel) => {
    instance?.setActiveCountry?.(country.id);
    instance?.setQuestOverlay?.({ guessId: model.lastGuessId || null, targetId: country.id, solved: true, distanceLabel });
    instance?.focusCountry?.(country.id);
    sfx.correct();
    refreshHud(prevKm);
  };

  mountAtlas2D(canvas, {
    getCountryMeta(id) {
      const c = byId.get(id);
      return c ? { name: c.name, region: c.region } : null;
    },
    allowPanZoom: true,
    onSelect(pickedId) {
      if (model.solved) return;
      const prevKm = model.lastWrong?.km || 0;
      if (pickedId === country.id) {
        model.solved = true;
        model.lastWrong = null;
        if (onSolved) onSolved();
        if (lastClickPos) spawnMapRipple(canvas, lastClickPos.x, lastClickPos.y, 'good');
        solveTarget(prevKm, prevKm > 0 ? `${prevKm.toLocaleString('id-ID')} km → 0 km` : 'Tepat sasaran!');
        return;
      }
      const guessed = byId.get(pickedId);
      if (!guessed) return;
      model.attempts += 1;
      model.lastGuessId = pickedId;
      if (onWrong) onWrong();
      if (lastClickPos) spawnMapRipple(canvas, lastClickPos.x, lastClickPos.y, 'warn');
      const km = haversineKm(guessed.lon, guessed.lat, country.lon, country.lat);
      const bearing = compassBearing(guessed.lon, guessed.lat, country.lon, country.lat);
      model.lastWrong = { name: guessed.name, km, bearing };
      instance?.setActiveCountry?.(pickedId);
      instance?.setQuestOverlay?.({ guessId: pickedId, targetId: country.id, solved: false });
      sfx.wrong();
      refreshHud(prevKm);
    },
  }).then(ctrl => {
    if (cancelled) { ctrl?.destroy?.(); return; }
    instance = ctrl;
    if (model.solved) {
      instance.setActiveCountry?.(country.id);
      instance.setQuestOverlay?.({ guessId: model.lastGuessId || null, targetId: country.id, solved: true });
      instance.focusCountry?.(country.id);
    }
  }).catch(() => {});

  bindControls({
    getInstance: () => instance,
    reveal: () => {
      if (model.solved) return;
      const prevKm = model.lastWrong?.km || 0;
      if (onReveal) onReveal();
      model.solved = true;
      model.lastWrong = null;
      solveTarget(prevKm, prevKm > 0 ? `${prevKm.toLocaleString('id-ID')} km` : country.name);
    },
  });

  return () => {
    cancelled = true;
    instance?.destroy?.();
    instance = null;
  };
}

export function mountPlayMap(root, { country, pool, play, sfx }) {
  const fact = ASIA_FACTS[country.id];
  return mountRadarMap(root, {
    canvasSelector: '#qt-play-map-canvas',
    country,
    pool,
    model: play,
    sfx,
    selectors: {
      hud: '[data-qt-map-feedback]', copy: '[data-qt-map-copy]', needle: '[data-qt-map-needle]',
      odo: '[data-qt-map-odo]', reveal: '[data-qt-map-reveal]', footer: '[data-qt-map-footer]',
    },
    solvedHtml: `<strong>Mendarat di ${escapeHtml(country.name)}!</strong> Ibu kota ${escapeHtml(fact.capital)}, kawasan ${escapeHtml(country.region)}.`,
    wrongHtml: w => `<strong>${escapeHtml(w.name)}</strong> belum tepat. Arahkan ke <strong>${escapeHtml(w.bearing.label)}</strong>.`,
    onWrong: () => { play.mistakes = (play.mistakes || 0) + 1; play.combo = 0; },
    onReveal: () => { play.mistakes = (play.mistakes || 0) + 1; },
    bindControls({ getInstance, reveal }) {
      root.querySelector('[data-qt-map-zoom]')?.addEventListener('click', () => {
        sfx.tick(); getInstance()?.focusCountry?.(null); getInstance()?.setRegion?.(country.region);
      });
      root.querySelector('[data-qt-map-in]')?.addEventListener('click', () => { sfx.tick(); getInstance()?.zoomIn?.(); });
      root.querySelector('[data-qt-map-out]')?.addEventListener('click', () => { sfx.tick(); getInstance()?.zoomOut?.(); });
      root.querySelector('[data-qt-map-reset]')?.addEventListener('click', () => {
        sfx.tick(); getInstance()?.focusCountry?.(null); getInstance()?.resetView?.();
      });
      root.querySelector('[data-qt-map-reveal]')?.addEventListener('click', reveal);
    },
  });
}

export function mountDailyMap(root, { daily, pool, sfx }) {
  const r = daily?.rounds?.[daily.roundIdx];
  if (!r || r.kind !== 'daily-map') return () => undefined;
  return mountRadarMap(root, {
    canvasSelector: '#qt-daily-map-canvas',
    country: r.country,
    pool,
    model: r,
    sfx,
    selectors: {
      hud: '[data-qt-daily-radar]', copy: '[data-qt-daily-map-fb]', needle: '[data-qt-daily-needle]',
      odo: '[data-qt-daily-odo]', reveal: '[data-qt-daily-map-reveal]', footer: '[data-qt-daily-map-foot]',
    },
    solvedHtml: `<strong>Mendarat di ${escapeHtml(r.country.name)}!</strong> ${escapeHtml(r.clues[0])} · ${escapeHtml(r.clues[1])}.`,
    wrongHtml: w => `<strong>${escapeHtml(w.name)}</strong> belum tepat — arahkan ke <strong>${escapeHtml(w.bearing.label)}</strong>.`,
    onSolved: () => { if (r.firstTry) daily.score += 1; },
    onWrong: () => { r.firstTry = false; },
    onReveal: () => { r.firstTry = false; },
    bindControls({ getInstance, reveal }) {
      root.querySelector('[data-qt-daily-map-region]')?.addEventListener('click', () => {
        sfx.tick(); getInstance()?.focusCountry?.(null); getInstance()?.setRegion?.(r.country.region);
      });
      root.querySelector('[data-qt-daily-map-reveal]')?.addEventListener('click', reveal);
      root.querySelectorAll('[data-qt-daily-zoom]').forEach(btn => {
        btn.addEventListener('click', () => {
          sfx.tick();
          const act = btn.dataset.qtDailyZoom;
          if (act === 'in') getInstance()?.zoomIn?.();
          else if (act === 'out') getInstance()?.zoomOut?.();
          else { getInstance()?.focusCountry?.(null); getInstance()?.resetView?.(); }
        });
      });
    },
  });
}

export function runRouletteOverlay({ state, pool, store, sfx, onSelect }) {
  if (state.rouletteRunning || pool.length < 2) return;
  state.rouletteRunning = true;
  state.celebrationModal = null;
  const unfinished = pool.filter(c => getCountryStars(store, c.id).length < TOTAL_STOPS && c.id !== state.countryId);
  const candidates = unfinished.length ? unfinished : pool.filter(c => c.id !== state.countryId);
  const target = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    state.rouletteRunning = false;
    onSelect(target.id);
    return;
  }

  document.querySelectorAll('.qt-roulette-overlay').forEach(el => el.remove());
  const overlay = document.createElement('div');
  overlay.className = 'qt-roulette-overlay';
  overlay.setAttribute('role', 'status');
  overlay.setAttribute('aria-live', 'polite');
  overlay.innerHTML = `<div class="qt-roulette-card">
    <div class="qt-roulette-compass" aria-hidden="true">
      <svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle cx="24" cy="24" r="20" stroke-dasharray="3 4" /><circle cx="24" cy="24" r="14" opacity=".4" />
        <polygon points="24,6 28,24 24,20 20,24" fill="currentColor" stroke="none" />
        <polygon points="24,42 20,24 24,28 28,24" fill="currentColor" opacity=".35" stroke="none" />
      </svg>
    </div>
    <span class="qt-roulette-kicker">Kompas Acak Asia</span>
    <div class="qt-roulette-media"><img src="${escapeHtml(getCountryPhoto(target.id))}" alt="" width="360" height="180"><span class="qt-roulette-iso">${escapeHtml(target.id)}</span></div>
    <strong class="qt-roulette-name">Memutar tujuan...</strong>
    <span class="qt-roulette-region">48 negara Asia</span>
    <div class="qt-roulette-burst" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--bi:${i}"></i>`).join('')}</div>
  </div>`;
  document.body.appendChild(overlay);

  const imgEl = overlay.querySelector('img');
  const isoEl = overlay.querySelector('.qt-roulette-iso');
  const nameEl = overlay.querySelector('.qt-roulette-name');
  const regEl = overlay.querySelector('.qt-roulette-region');
  const cardEl = overlay.querySelector('.qt-roulette-card');
  const compassEl = overlay.querySelector('.qt-roulette-compass svg');

  let step = 0;
  const total = 10;
  const tickStep = () => {
    step += 1;
    const isFinal = step >= total;
    const sample = isFinal ? target : candidates[Math.floor(Math.random() * candidates.length)];
    if (isFinal) sfx.chimeSoft(); else sfx.dialTick(step / total);
    if (compassEl) compassEl.style.transform = `rotate(${step * 78 + (isFinal ? 0 : 18)}deg)`;
    if (sample) {
      if (imgEl) imgEl.src = getCountryPhoto(sample.id);
      if (isoEl) isoEl.textContent = sample.id;
      if (nameEl) { nameEl.textContent = sample.name; nameEl.classList.remove('is-tick'); void nameEl.offsetWidth; nameEl.classList.add('is-tick'); }
      if (regEl) regEl.textContent = `${sample.region} · ${ASIA_FACTS[sample.id]?.capital || ''}`;
    }
    if (!isFinal) {
      window.setTimeout(tickStep, 55 + step * 20);
      return;
    }
    cardEl?.classList.add('is-locked');
    window.setTimeout(() => {
      overlay.remove();
      state.rouletteRunning = false;
      state.arrivedCountries.delete(target.id);
      onSelect(target.id);
    }, 620);
  };
  tickStep();
}
