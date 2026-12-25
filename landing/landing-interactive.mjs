import { getCurrentUser } from './auth.mjs';
import { isMobileDevice } from './mobile-guard.mjs';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function mountBoardingCta() {
  const section = document.getElementById('mulai');
  if (!section) return;

  const holderEl = document.getElementById('boarding-holder');
  const primaryBtn = document.getElementById('boarding-primary-cta');
  const registerBtn = document.getElementById('boarding-register-cta');
  const stampBtn = document.getElementById('boarding-stamp-preview');

  const user = getCurrentUser();
  if (user) {
    if (holderEl) holderEl.textContent = user.name;
    if (primaryBtn) {
      primaryBtn.href = '/dashboard';
      primaryBtn.textContent = 'Lanjutkan ke Dashboard →';
    }
    if (registerBtn) registerBtn.hidden = true;
  }

  stampBtn?.addEventListener('click', () => {
    stampBtn.dataset.stamped = 'false';
    void stampBtn.offsetWidth;
    stampBtn.dataset.stamped = 'true';
    const caption = stampBtn.querySelector('small');
    if (caption) caption.textContent = 'TERCAP · SIAP TERBANG';
  });
}

// 3 handcrafted cumulus silhouettes (tall puff, wide soft, twin crown) with shaded under-crescent
const CLOUD_SHAPES = [
  {
    vb: '0 0 320 150',
    body: 'M46 132 C22 132 10 120 10 105 C10 90 24 80 42 79 C48 56 70 40 96 42 C110 18 140 6 172 10 C202 14 226 34 234 60 C252 56 272 66 280 84 C298 86 310 98 310 112 C310 126 296 132 274 132 Z',
    shade: 'M46 132 C30 132 18 126 14 116 C56 122 86 106 116 112 C158 120 202 104 246 114 C272 120 294 118 308 114 C306 126 294 132 274 132 Z',
  },
  {
    vb: '0 0 360 145',
    body: 'M44 128 C20 128 8 116 8 102 C8 88 22 76 42 74 C54 44 88 24 126 28 C148 12 182 8 212 24 C236 16 266 26 282 48 C306 48 326 64 330 84 C344 88 352 98 352 110 C352 122 338 128 316 128 Z',
    shade: 'M44 128 C26 128 14 122 10 112 C62 118 118 100 176 108 C236 116 292 106 348 110 C346 122 334 128 314 128 Z',
  },
  {
    vb: '0 0 300 148',
    body: 'M42 132 C20 132 10 120 10 106 C10 92 24 80 42 80 C50 48 82 26 118 30 C138 10 174 8 198 28 C220 26 244 40 254 64 C274 68 290 84 290 104 C290 122 276 132 252 132 Z',
    shade: 'M42 132 C26 132 14 124 12 114 C52 118 82 96 122 104 C166 114 214 108 286 112 C282 124 270 132 250 132 Z',
  },
];

// 26 overlapping cumulus clouds across 4 depth planes (z=1 far mist .. z=4 hero foreground)
// [x%, y%, widthVw, depth(1..4), shapeIdx, frontLayer]
const CLOUD_SEA = [
  // Layer 1: Far soft mist clouds filling the entire sky backdrop
  [12, 16, 42, 1, 1, false],
  [52, 10, 46, 1, 0, false],
  [88, 18, 44, 1, 2, false],
  [20, 56, 48, 1, 0, false],
  [80, 52, 46, 1, 1, false],
  [50, 74, 52, 1, 1, false],

  // Layer 2: Mid-far cumulus giving dense layered depth
  [6, 36, 30, 2, 0, false],
  [30, 22, 26, 2, 2, false],
  [68, 24, 28, 2, 0, false],
  [94, 38, 30, 2, 1, false],
  [16, 76, 32, 2, 1, false],
  [84, 76, 32, 2, 0, false],
  [44, 58, 26, 2, 2, false],
  [62, 60, 24, 2, 0, false],

  // Layer 3: Mid-near bright clouds framing the sunlit center window
  [18, 10, 24, 3, 2, false],
  [82, 12, 25, 3, 0, false],
  [8, 62, 28, 3, 1, false],
  [92, 62, 28, 3, 2, false],
  [30, 42, 21, 3, 0, false],
  [72, 40, 22, 3, 1, false],

  // Layer 4: Hero foreground bright sunlit cumulus (in front of Nara's shoulders + edges)
  [50, 92, 38, 4, 1, true],
  [24, 90, 34, 4, 0, true],
  [76, 90, 34, 4, 2, true],
  [4, 88, 30, 4, 2, true],
  [96, 88, 30, 4, 0, true],
  [10, 8, 26, 4, 1, true],
  [90, 8, 26, 4, 0, true],
];

const DEPTH_PALETTES = {
  1: { body: '#d3e5dd', shade: '#c2d8cf', op: 0.9, speed: 0.72, scale: 1.38 },
  2: { body: '#e5f1ec', shade: '#d1e3db', op: 0.96, speed: 1.05, scale: 1.65 },
  3: { body: '#f4faf7', shade: '#dcebe4', op: 0.98, speed: 1.48, scale: 1.98 },
  4: { body: '#ffffff', shade: '#e2efe9', op: 1.0, speed: 1.95, scale: 2.35 },
};

function populateCloudSea(backHost, frontHost) {
  const NS = 'http://www.w3.org/2000/svg';
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 800;
  const isMobile = vw < 640;
  const items = [];

  CLOUD_SEA.forEach(([x, y, wVw, depth, shapeIdx, isFront], idx) => {
    const shape = CLOUD_SHAPES[shapeIdx % CLOUD_SHAPES.length];
    const pal = DEPTH_PALETTES[depth];
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', shape.vb);
    svg.setAttribute('class', 'cloud-puff');
    svg.setAttribute('aria-hidden', 'true');

    const inner = document.createElementNS(NS, 'g');
    inner.setAttribute('class', 'cloud-puff-inner');

    const body = document.createElementNS(NS, 'path');
    body.setAttribute('d', shape.body);
    body.setAttribute('fill', pal.body);

    const shade = document.createElementNS(NS, 'path');
    shade.setAttribute('d', shape.shade);
    shade.setAttribute('fill', pal.shade);

    inner.append(body, shade);
    svg.appendChild(inner);

    let dx = x - 50;
    let dy = y - 48;
    if (Math.abs(dx) < 8) dx = idx % 2 === 0 ? -18 : 18;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    const flyPxX = Math.round(nx * vw * 0.56 * (0.75 + depth * 0.16));
    const flyPxY = Math.round(ny * vh * 0.42 * (0.75 + depth * 0.16));

    const dist = Math.hypot(x - 50, y - 48);
    const delayMs = Math.round(Math.min(80, dist * 1.3));
    const widthVal = isMobile ? `${Math.round(wVw * 1.9)}vw` : `${wVw}vw`;

    svg.style.setProperty('--x', `${x}%`);
    svg.style.setProperty('--y', `${y}%`);
    svg.style.setProperty('--w', widthVal);
    svg.style.setProperty('--op', String(pal.op));
    svg.style.setProperty('--drift', `${6 + depth * 3}px`);
    svg.style.setProperty('--dur', `${7 + (idx % 5) * 1.5}s`);
    svg.style.setProperty('--drift-delay', `${-(idx % 6) * 0.8}s`);

    (isFront ? frontHost : backHost)?.appendChild(svg);
    items.push({
      el: svg,
      op: pal.op,
      flyPxX,
      flyPxY,
      endScale: Number((1.15 + depth * 0.14).toFixed(2)),
      delayMs,
      durationMs: 470 + depth * 35,
    });
  });

  return items;
}

function mountCloudOpening() {
  const curtain = document.getElementById('cloud-opening');
  if (!curtain) return;
  if (document.documentElement.classList.contains('skip-cloud-intro')) {
    curtain.dataset.state = 'done';
    return;
  }

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) {
    curtain.dataset.state = 'done';
    return;
  }

  const back = document.getElementById('cloud-field-back');
  const front = document.getElementById('cloud-field-front');
  const clouds = populateCloudSea(back, front);
  const backdrop = curtain.querySelector('.cloud-opening-backdrop');
  const center = curtain.querySelector('.cloud-opening-center');
  const nara = curtain.querySelector('.cloud-nara-peek');
  const skipBtn = document.getElementById('cloud-skip-btn');

  const input = new AbortController();
  const { signal } = input;
  const hold = 360;
  const duration = 1070;

  curtain.dataset.state = 'open';
  curtain.animate(
    [{ opacity: 1 }, { opacity: 1, offset: 0.54 }, { opacity: 0 }],
    { duration, fill: 'forwards' },
  );
  center?.animate(
    [
      { opacity: 0, transform: 'translate3d(0, 18px, 0) scale(0.96)' },
      { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
    ],
    { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
  );
  nara?.animate(
    [
      { opacity: 0, transform: 'translate3d(-50%, 64px, 0) scale(0.9)' },
      { opacity: 1, transform: 'translate3d(-50%, 0, 0) scale(1)' },
    ],
    { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
  );

  function finish(restoreFocus = false) {
    const hadFocus = curtain.contains(document.activeElement);
    clearTimeout(finishTimer);
    input.abort();
    curtain.dataset.state = 'done';
    back?.replaceChildren();
    front?.replaceChildren();
    try {
      sessionStorage.setItem('sapa-asia.intro.seen', '1');
    } catch {
      // Storage can be unavailable in restricted browsing modes.
    }
    if (restoreFocus || hadFocus) document.querySelector('.skip-link')?.focus({ preventScroll: true });
  }

  backdrop?.animate(
    [{ opacity: 1 }, { opacity: 0 }],
    { duration: 410, delay: hold, easing: 'ease-in-out', fill: 'forwards' },
  );
  center?.animate(
    [
      { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
      { opacity: 0, transform: 'translate3d(0, -40px, 0) scale(1.06)' },
    ],
    { duration: 300, delay: hold, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
  );
  nara?.animate(
    [
      { opacity: 1, transform: 'translate3d(-50%, 0, 0) scale(1)' },
      { opacity: 0, transform: 'translate3d(-50%, 260px, 0) scale(1.12)' },
    ],
    { duration: 450, delay: hold, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
  );

  for (const cloud of clouds) {
    cloud.el.animate(
      [
        { transform: 'translate3d(-50%, -50%, 0) scale(1)', opacity: cloud.op },
        { transform: `translate3d(calc(-50% + ${cloud.flyPxX}px), calc(-50% + ${cloud.flyPxY}px), 0) scale(${cloud.endScale})`, opacity: 0 },
      ],
      {
        duration: cloud.durationMs,
        delay: hold + cloud.delayMs,
        easing: 'cubic-bezier(0.42, 0, 0.2, 1)',
        fill: 'forwards',
      },
    );
  }

  function onKey(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      finish(true);
    } else if (['Tab', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key) &&
      !curtain.contains(document.activeElement)) {
      finish();
    }
  }

  const finishTimer = setTimeout(finish, duration);
  skipBtn?.addEventListener('click', event => {
    event.stopPropagation();
    finish(true);
  }, { signal });
  curtain.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    finish();
  }, { signal });
  window.addEventListener('keydown', onKey, { capture: true, signal });
  window.addEventListener('wheel', () => finish(), { capture: true, passive: true, signal });
  window.addEventListener('touchmove', () => finish(), { capture: true, passive: true, signal });
  motion.addEventListener('change', () => {
    if (motion.matches) finish();
  }, { signal });
}

function mountFieldGuide() {
  const guide = document.querySelector('#cara-kerja [data-field-guide]');
  if (!guide) return;

  const nav = guide.querySelector('[data-guide-nav]');
  const buttons = [...guide.querySelectorAll('[data-guide-index]')];
  const entries = [...guide.querySelectorAll('[data-guide-entry]')];
  const actions = guide.querySelector('[data-guide-actions]');
  const previous = actions?.querySelector('[data-guide-prev]');
  const next = actions?.querySelector('[data-guide-next]');
  const status = guide.querySelector('[data-guide-status]');
  if (!nav || !previous || !next || buttons.length !== 4 || entries.length !== buttons.length) return;
  if (!buttons.every((button, index) => button.dataset.guideIndex === String(index) &&
    entries[index].dataset.guideEntry === String(index))) return;

  const lastIndex = buttons.length - 1;
  const compactNav = window.matchMedia('(max-width: 655px)');
  const header = document.querySelector('.site-header');
  let activeIndex = 0;

  function rememberedStep() {
    const index = history.state?.sapaFieldGuideStep;
    return Number.isInteger(index) && index >= 0 && index <= lastIndex ? index : 0;
  }

  function select(index, focusTarget) {
    const focus = document.activeElement;
    const hidingFocusedEntry = index !== activeIndex && entries[activeIndex].contains(focus);
    activeIndex = index;
    guide.dataset.guideActive = String(index);
    for (const [step, button] of buttons.entries()) {
      button.setAttribute('aria-pressed', String(step === index));
      entries[step].hidden = step !== index;
    }
    previous.disabled = index === 0;
    next.disabled = index === lastIndex;
    if (status) {
      const title = buttons[index].dataset.guideLabel;
      const position = `Langkah ${index + 1} dari ${buttons.length}`;
      status.textContent = title ? `${position} · ${title}` : position;
    }
    if (focusTarget === 'heading') {
      const heading = document.getElementById(entries[index].getAttribute('aria-labelledby'));
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        const { top, bottom } = heading.getBoundingClientRect();
        if (top < (header?.getBoundingClientRect().bottom ?? 0) || bottom > window.innerHeight) {
          heading.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
        return;
      }
    }
    if (focusTarget === 'step' || hidingFocusedEntry ||
      (focus === previous && previous.disabled) || (focus === next && next.disabled)) {
      buttons[index].focus({ preventScroll: true });
    }
  }

  function choose(index, focusTarget) {
    select(index, focusTarget);
    if (rememberedStep() === index) return;
    try {
      history.replaceState({ ...history.state, sapaFieldGuideStep: index }, '');
    } catch {
      return;
    }
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => choose(index));
    button.addEventListener('keydown', event => {
      const stride = compactNav.matches ? 2 : 1;
      const destination = {
        ArrowLeft: index - 1,
        ArrowUp: index - stride >= 0 ? index - stride : index,
        ArrowRight: index + 1,
        ArrowDown: index + stride <= lastIndex ? index + stride : index,
        Home: 0,
        End: lastIndex,
      }[event.key];
      if (typeof destination !== 'number' || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      choose(clamp(destination, 0, lastIndex), 'step');
    });
  });
  previous.addEventListener('click', event => choose(Math.max(0, activeIndex - 1), event.detail === 0 ? 'heading' : undefined));
  next.addEventListener('click', event => choose(Math.min(lastIndex, activeIndex + 1), event.detail === 0 ? 'heading' : undefined));
  window.addEventListener('popstate', () => select(rememberedStep()));

  const audio = guide.querySelector('[data-speak-text]');
  if (audio) audio.hidden = false;

  const stampButton = guide.querySelector('[data-guide-stamp]');
  const imprint = guide.querySelector('[data-guide-stamp-imprint]');
  const stampStatus = guide.querySelector('[data-guide-stamp-status]');
  if (stampButton && imprint) {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let stampAnimation;
    stampButton.hidden = false;
    imprint.hidden = true;
    stampButton.addEventListener('click', () => {
      stampAnimation?.cancel();
      imprint.hidden = false;
      if (!motion.matches) {
        stampAnimation = imprint.animate([
          { opacity: 0, scale: '1.18' },
          { opacity: 1, scale: '0.96', offset: 0.66 },
          { opacity: 1, scale: '1' },
        ], { duration: 300, easing: 'ease-out' });
      }
      if (stampStatus) stampStatus.textContent = 'Contoh stempel Jepang tercap.';
    });
  }

  guide.toggleAttribute('data-guide-ready', true);
  nav.hidden = false;
  actions.hidden = false;
  select(rememberedStep());
}

function mountSmoothScroll() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  let currentY = window.scrollY;
  let targetY = currentY;
  let expectedY = currentY;
  let rafId = 0;
  let lastNow = 0;
  let active = false;

  function maxScrollY() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function hasScrollableAncestor(node, deltaY) {
    let el = node instanceof Element ? node : null;
    while (el && el !== document.body && el !== root) {
      if (el.tagName === 'DIALOG') return true;
      const style = getComputedStyle(el);
      const oy = style.overflowY;
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
        const atTop = el.scrollTop <= 0;
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
        if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  function stopAnim() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastNow = 0;
  }

  function syncFromNative() {
    const sy = window.scrollY;
    if (Math.abs(sy - expectedY) <= 3) return;
    currentY = sy;
    targetY = sy;
    expectedY = sy;
    stopAnim();
  }

  function tick(now) {
    rafId = 0;
    const dt = lastNow ? Math.min(0.06, Math.max(0.004, (now - lastNow) / 1000)) : 0.016;
    lastNow = now;

    const maxY = maxScrollY();
    targetY = clamp(targetY, 0, maxY);
    const diff = targetY - currentY;

    if (Math.abs(diff) < 0.5) {
      currentY = targetY;
      expectedY = Math.round(currentY);
      window.scrollTo(0, expectedY);
      lastNow = 0;
      return;
    }

    const alpha = 1 - Math.exp(-dt * 8.6);
    currentY += diff * alpha;
    expectedY = currentY;
    window.scrollTo(0, currentY);
    rafId = requestAnimationFrame(tick);
  }

  function smoothScrollTo(y) {
    const dest = clamp(y, 0, maxScrollY());
    if (reducedMotion.matches) {
      stopAnim();
      window.scrollTo(0, dest);
      currentY = targetY = expectedY = window.scrollY;
      return;
    }
    if (!rafId) currentY = expectedY = window.scrollY;
    targetY = dest;
    if (!rafId) {
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function onWheel(event) {
    if (!active || reducedMotion.matches || event.ctrlKey || event.defaultPrevented) return;
    if (document.querySelector('dialog[open]')) return;
    if (event.target instanceof Element && event.target.closest('#cara-kerja')) return;
    const curtain = document.getElementById('cloud-opening');
    if (curtain && curtain.dataset.state === 'open') return;

    let dy = event.deltaY;
    if (event.deltaMode === 1) dy *= 18;
    else if (event.deltaMode === 2) dy *= window.innerHeight * 0.85;
    if (Math.abs(dy) < 0.1) return;

    if (hasScrollableAncestor(event.target, dy)) return;

    event.preventDefault();
    if (!rafId) currentY = expectedY = window.scrollY;
    const step = clamp(dy * 1.05, -280, 280);
    targetY = clamp(targetY + step, 0, maxScrollY());
    if (!rafId) {
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function onAnchorClick(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;
    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;
    const targetEl = document.getElementById(hash.slice(1));
    if (!targetEl) return;

    if (location.hash !== hash) {
      try {
        history.pushState(history.state, '', hash);
      } catch {
        return;
      }
    }
    event.preventDefault();
    for (let details = targetEl.closest('details'); details; details = details.parentElement.closest('details')) {
      details.open = true;
    }
    const marginTop = parseFloat(getComputedStyle(targetEl).scrollMarginTop) || 0;
    const destTop = window.scrollY + targetEl.getBoundingClientRect().top - marginTop;
    if (!targetEl.hasAttribute('tabindex')) targetEl.tabIndex = -1;
    targetEl.focus({ preventScroll: true });
    smoothScrollTo(destTop);
  }

  function updateMode() {
    active = !reducedMotion.matches;
    root.classList.toggle('has-smooth-scroll', active);
    if (!active) stopAnim();
  }

  function forceSync() {
    currentY = targetY = expectedY = window.scrollY;
    stopAnim();
  }

  window.__sapaSmoothScrollTo = smoothScrollTo;
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', syncFromNative, { passive: true });
  window.addEventListener('popstate', forceSync);
  window.addEventListener('touchstart', forceSync, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
      forceSync();
    }
  }, { passive: true });
  document.addEventListener('click', onAnchorClick);
  reducedMotion.addEventListener('change', updateMode);
  updateMode();
}

function mountMobileAnatomy2D() {
  const section = document.getElementById('anatomi-asia');
  if (!section) return;
  document.getElementById('anatomy-canvas')?.remove();
  const pins = document.getElementById('fly-pins');
  if (pins) pins.hidden = true;
  section.dataset.flyState = '2d';

  const stops = [
    {
      id: 'asia-tenggara', step: '01 / 05', count: '11 negara', region: 'Asia Tenggara', greeting: 'Selamat pagi',
      coords: '4° LS · 110° BT', copy: 'Gugusan pulau khatulistiwa dan semenanjung maritim di jalur rempah.',
      profileHref: '/profil/indonesia', profileLabel: 'Profil Indonesia →',
      photos: [
        { src: '/landing/profile/photos/IDN/borobudur.webp', title: 'Candi Borobudur · Magelang' },
        { src: '/landing/profile/photos/IDN/batik-tulis.webp', title: 'Canting Batik Tulis · Yogyakarta' },
        { src: '/landing/profile/photos/SGP/marina-bay.webp', title: 'Taman Marina Bay · Singapura' },
      ],
    },
    {
      id: 'asia-timur', step: '02 / 05', count: '5 negara', region: 'Asia Timur', greeting: 'すみません · 감사합니다',
      coords: '36° LU · 135° BT', copy: 'Kepulauan berbukit, tradisi tata krama halus, dan warisan istana klasik.',
      profileHref: '/profil/jepang', profileLabel: 'Profil Jepang →',
      photos: [
        { src: '/landing/profile/photos/KOR/gyeonghoeru.webp', title: 'Paviliun Gyeonghoeru · Seoul' },
        { src: '/landing/profile/photos/JPN/senso-ji.webp', title: 'Aula Senso-ji · Asakusa, Tokyo' },
        { src: '/landing/profile/photos/KOR/bukchon.webp', title: 'Desa Hanok Bukchon · Seoul' },
      ],
    },
    {
      id: 'asia-selatan', step: '03 / 05', count: '9 negara', region: 'Asia Selatan', greeting: 'नमस्ते',
      coords: '28° LU · 85° BT', copy: 'Punggung pegunungan Himalaya yang menaungi lembah sungai dan aksara kuno.',
      profileHref: '/profil/nepal', profileLabel: 'Profil Nepal →',
      photos: [
        { src: '/landing/media/regions/himalaya-nepal.webp', title: 'Puncak Everest & Lhotse · Nepal' },
        { src: '/landing/media/regions/taj-mahal.webp', title: 'Taj Mahal · Agra, India' },
        { src: '/landing/media/regions/paro-bhutan.webp', title: 'Biara Paro Taktsang · Bhutan' },
      ],
    },
    {
      id: 'asia-tengah', step: '04 / 05', count: '5 negara', region: 'Asia Tengah', greeting: 'Салем · Salom',
      coords: '43° LU · 67° BT', copy: 'Stepa luas dan kota persinggahan Jalur Sutra di jantung daratan Eurasia.',
      profileHref: '/profil/uzbekistan', profileLabel: 'Profil Uzbekistan →',
      photos: [
        { src: '/landing/media/regions/registan-uzbekistan.webp', title: 'Alun-Alun Registan · Samarkand, Uzbekistan' },
        { src: '/landing/media/regions/almaty-kazakhstan.webp', title: 'Danau Big Almaty · Kazakhstan' },
        { src: '/landing/media/regions/tianshan-kyrgyzstan.webp', title: 'Danau Issyk-Kul & Tian Shan · Kirgizstan' },
      ],
    },
    {
      id: 'asia-barat', step: '05 / 05', count: '18 negara', region: 'Asia Barat', greeting: 'Merhaba · أهلاً',
      coords: '35° LU · 34° BT', copy: 'Gerbang tiga benua dari selat Bosphorus Anatolia hingga ngarai batu Petra.',
      profileHref: '/profil/turki', profileLabel: 'Profil Turki →',
      photos: [
        { src: '/landing/profile/photos/JOR/al-khazneh.webp', title: 'Al-Khazneh Petra · Yordania' },
        { src: '/landing/profile/photos/TUR/masjid-sultan-ahmed.webp', title: 'Masjid Sultan Ahmed · Istanbul' },
        { src: '/landing/profile/photos/TUR/kapali-carsi.webp', title: 'Grand Bazaar · Istanbul' },
      ],
    },
  ];

  const stepEl = document.getElementById('fly-step-badge');
  const countEl = document.getElementById('fly-count');
  const regionEl = document.getElementById('fly-region');
  const greetingEl = document.getElementById('fly-greeting-pill');
  const coordsEl = document.getElementById('fly-coords');
  const copyEl = document.getElementById('fly-copy');
  const linkEl = document.getElementById('fly-profile-link');
  const photoEl = document.getElementById('fly-photo');
  const photoTitleEl = document.getElementById('fly-photo-title');
  const photoIndexEl = document.getElementById('fly-photo-index');
  const thumbs = [...section.querySelectorAll('.fly-thumb')];
  const pills = [...section.querySelectorAll('.fly-pill')];
  let current = 0;

  function showPhoto(stop, photoIdx) {
    const p = stop.photos[photoIdx] || stop.photos[0];
    if (photoEl) { photoEl.src = p.src; photoEl.alt = p.title; }
    if (photoTitleEl) photoTitleEl.textContent = p.title;
    if (photoIndexEl) photoIndexEl.textContent = `${photoIdx + 1} / ${stop.photos.length}`;
    thumbs.forEach((btn, idx) => {
      btn.setAttribute('aria-pressed', String(idx === photoIdx));
      const img = btn.querySelector('img');
      if (img && stop.photos[idx]) img.src = stop.photos[idx].src;
    });
  }

  function showStop(idx) {
    current = Math.max(0, Math.min(stops.length - 1, idx));
    const s = stops[current];
    section.dataset.flyStopId = s.id;
    if (stepEl) stepEl.textContent = s.step;
    if (countEl) countEl.textContent = s.count;
    if (regionEl) regionEl.textContent = s.region;
    if (greetingEl) greetingEl.textContent = s.greeting;
    if (coordsEl) coordsEl.textContent = s.coords;
    if (copyEl) copyEl.textContent = s.copy;
    if (linkEl) { linkEl.href = s.profileHref; linkEl.textContent = s.profileLabel; }
    pills.forEach((p, i) => p.setAttribute('aria-pressed', String(i === current)));
    showPhoto(s, 0);
  }

  pills.forEach(btn => btn.addEventListener('click', () => showStop(Number(btn.dataset.flyStop) || 0)));
  thumbs.forEach(btn => btn.addEventListener('click', () => showPhoto(stops[current], Number(btn.dataset.photoIdx) || 0)));
  showStop(0);
}

if (typeof document !== 'undefined') {
  mountSmoothScroll();
  mountCloudOpening();
  mountFieldGuide();
  if (isMobileDevice()) {
    mountMobileAnatomy2D();
  } else {
    void import('./anatomy-flythrough.mjs').then(({ mountAnatomyFlythrough }) => mountAnatomyFlythrough());
  }
  mountBoardingCta();
}
