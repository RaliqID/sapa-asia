// Tactile cartographic & game-feel helpers for Sapa Asia Quest.

export function formatCoordinates(lon, lat) {
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return 'Asia · Garis Meridian';
  const latDir = lat >= 0 ? 'U' : 'S';
  const lonDir = lon >= 0 ? 'T' : 'B';
  return `${Math.abs(lat).toFixed(2)}° ${latDir} · ${Math.abs(lon).toFixed(2)}° ${lonDir}`;
}

export function animateOdometer(el, fromValue, toValue, durationMs = 460) {
  if (!el) return;
  const startVal = Math.max(0, Math.round(Number(fromValue) || 0));
  const endVal = Math.max(0, Math.round(Number(toValue) || 0));
  if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches || startVal === endVal) {
    el.textContent = endVal.toLocaleString('id-ID');
    return;
  }
  const startTime = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - startTime) / durationMs);
    const eased = 1 - (1 - t) ** 3;
    const current = Math.round(startVal + (endVal - startVal) * eased);
    el.textContent = current.toLocaleString('id-ID');
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Horizontal swipe + tilt for Pos 03 Etiquette cards (with safe vertical scroll & keyboard support)
export function bindSwipeCard(cardEl, { onChoose, disabled = false } = {}) {
  if (!cardEl || disabled || typeof onChoose !== 'function') return;
  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let dx = 0;
  let lockedAxis = null; // 'x' | 'y' | null

  const resetCard = () => {
    cardEl.style.transform = '';
    cardEl.classList.remove('is-tilt-left', 'is-tilt-right');
  };

  cardEl.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    dragging = true;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    dx = 0;
    lockedAxis = null;
    try { cardEl.setPointerCapture(pointerId); } catch { /* pointer capture optional on synthetic events */ }
  });

  cardEl.addEventListener('pointermove', event => {
    if (!dragging || event.pointerId !== pointerId) return;
    const curDx = event.clientX - startX;
    const curDy = event.clientY - startY;
    if (!lockedAxis && (Math.abs(curDx) > 8 || Math.abs(curDy) > 8)) {
      lockedAxis = Math.abs(curDx) >= Math.abs(curDy) ? 'x' : 'y';
    }
    if (lockedAxis !== 'x') return;
    dx = Math.max(-130, Math.min(130, curDx));
    const rot = (dx / 130) * 6.5;
    cardEl.style.transform = `translateX(${dx}px) rotate(${rot.toFixed(2)}deg)`;
    cardEl.classList.toggle('is-tilt-right', dx > 24);
    cardEl.classList.toggle('is-tilt-left', dx < -24);
  });

  const finishDrag = event => {
    if (!dragging || event.pointerId !== pointerId) return;
    dragging = false;
    try { cardEl.releasePointerCapture(pointerId); } catch { /* pointer may already be released */ }
    pointerId = null;
    const finalDx = dx;
    dx = 0;
    lockedAxis = null;
    resetCard();
    if (finalDx >= 64) {
      onChoose('do');
    } else if (finalDx <= -64) {
      onChoose('avoid');
    }
  };

  cardEl.addEventListener('pointerup', finishDrag);
  cardEl.addEventListener('pointercancel', finishDrag);

  cardEl.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      onChoose('do');
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onChoose('avoid');
    }
  });
}

// Physical Press-and-Hold wood stamp with instant click / keyboard fallback
export function bindStampHold(btnEl, { onStamp, sfx } = {}) {
  if (!btnEl || typeof onStamp !== 'function') return;
  const bar = btnEl.querySelector('.qt-stamp-hold-bar');
  let rafId = 0;
  let pressing = false;
  let completed = false;
  let startTime = 0;
  const HOLD_MS = 320;

  const triggerStamp = () => {
    if (completed) return;
    completed = true;
    pressing = false;
    if (rafId) cancelAnimationFrame(rafId);
    btnEl.classList.remove('is-pressing');
    if (bar) bar.style.width = '100%';
    onStamp();
  };

  const cancelHold = () => {
    if (!pressing || completed) return;
    pressing = false;
    if (rafId) cancelAnimationFrame(rafId);
    btnEl.classList.remove('is-pressing');
    const heldFor = performance.now() - startTime;
    if (heldFor >= 40) {
      // Quick intentional tap also stamps cleanly so desktop & mobile feel effortless
      triggerStamp();
    } else if (bar) {
      bar.style.width = '0%';
    }
  };

  const step = now => {
    if (!pressing || completed) return;
    const pct = Math.min(100, ((now - startTime) / HOLD_MS) * 100);
    if (bar) bar.style.width = `${pct.toFixed(1)}%`;
    if (pct >= 100) {
      triggerStamp();
      return;
    }
    rafId = requestAnimationFrame(step);
  };

  btnEl.addEventListener('pointerdown', event => {
    if (completed || (event.pointerType === 'mouse' && event.button !== 0)) return;
    pressing = true;
    startTime = performance.now();
    btnEl.classList.add('is-pressing');
    sfx?.tick?.();
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      triggerStamp();
      return;
    }
    rafId = requestAnimationFrame(step);
  });

  btnEl.addEventListener('pointerup', cancelHold);
  btnEl.addEventListener('pointerleave', () => {
    if (pressing && !completed) {
      pressing = false;
      if (rafId) cancelAnimationFrame(rafId);
      btnEl.classList.remove('is-pressing');
      if (bar) bar.style.width = '0%';
    }
  });
  btnEl.addEventListener('pointercancel', () => {
    pressing = false;
    if (rafId) cancelAnimationFrame(rafId);
    btnEl.classList.remove('is-pressing');
    if (bar) bar.style.width = '0%';
  });

  btnEl.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      triggerStamp();
    }
  });
}
