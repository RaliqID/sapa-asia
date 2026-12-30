const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  earth: '<path d="M21.54 15H17a2 2 0 0 0-2 2v4.54"/><path d="M7 3.34V5a3 3 0 0 0 3 3 2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"/><path d="M11 21.95V18a2 2 0 0 0-2-2 2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"/><circle cx="12" cy="12" r="10"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  barChart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  mapPin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  shapes: '<path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z"/><rect x="3" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>',
  ppoppi: '<circle cx="11" cy="13" r="7"/><path d="M11 6.5v3M17.2 8.2l-2.1 2.1M20.5 13h-3M17.2 17.8l-2.1-2.1M11 19.5v-3M6.9 15.1l2.1-2.1"/><path d="M19 2l2.5 2.5-5.5 5.5"/>',
  flag: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',
  diamond: '<path d="M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41l-7.59-7.59a2.41 2.41 0 0 0-3.41 0Z"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  volume2: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
  volumeX: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  rotateCcw: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  share2: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  download: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  link2: '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  lightbulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  menu: '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
  play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
  award: '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
  flower: '<path d="M12 5a3 3 0 1 1 3 3m-3-3a3 3 0 1 0-3 3m3-3v1M9 8a3 3 0 1 0 3 3M9 8h1m5 0a3 3 0 1 1-3 3m3-3h-1m-2 3v-1"/><circle cx="12" cy="8" r="2"/><path d="M12 10v12"/><path d="M12 22c4.2 0 7-1.667 7-5-4.2 0-7 1.667-7 5Z"/><path d="M12 22c-4.2 0-7-1.667-7-5 4.2 0 7 1.667 7 5Z"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  timer: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/>',
  helpCircle: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  congklak: '<rect x="2" y="6" width="20" height="12" rx="6"/><circle cx="5.5" cy="12" r="1.8"/><circle cx="18.5" cy="12" r="1.8"/><circle cx="9.5" cy="9.8" r="1"/><circle cx="12" cy="9.8" r="1"/><circle cx="14.5" cy="9.8" r="1"/><circle cx="9.5" cy="14.2" r="1"/><circle cx="12" cy="14.2" r="1"/><circle cx="14.5" cy="14.2" r="1"/>',
  chess: '<path d="M12 3v4m-2-2h4M7 19h10m-9-2 1.2-6.5c.3-1.4 1.5-2.5 2.8-2.5s2.5 1.1 2.8 2.5L16 17"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
};

export function iconHtml(name, className = 'h-4 w-4', strokeWidth = 1.75) {
  const body = ICON_PATHS[name] ?? ICON_PATHS.globe;
  return `<svg xmlns="${SVG_NS}" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" class="lucide ${className}" aria-hidden="true">${body}</svg>`;
}

const HUB_ART = {
  globeskip: `
    <defs>
      <linearGradient id="hub-rh-sea" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1c5646"/>
        <stop offset="58%" stop-color="#10362b"/>
        <stop offset="100%" stop-color="#0b241d"/>
      </linearGradient>
      <linearGradient id="hub-rh-land" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#6fa87a"/>
        <stop offset="55%" stop-color="#457f59"/>
        <stop offset="100%" stop-color="#2c5c3f"/>
      </linearGradient>
      <linearGradient id="hub-rh-arc" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stop-color="#ffd56b"/>
        <stop offset="100%" stop-color="#f29d38"/>
      </linearGradient>
      <clipPath id="hub-rh-clip"><rect x="4" y="8" width="112" height="104" rx="16"/></clipPath>
    </defs>
    <g clip-path="url(#hub-rh-clip)" stroke="none">
      <rect x="4" y="8" width="112" height="104" fill="url(#hub-rh-sea)"/>
      <circle cx="88" cy="24" r="28" fill="#eab354" opacity="0.14"/>
      <path d="M4 34h112M4 60h112M4 86h112M32 8v104M60 8v104M88 8v104" stroke="#d8f0e2" stroke-width="0.6" opacity="0.12"/>
      <!-- Stylized Asia landmass silhouettes with elevation depth -->
      <path d="M8 52c8-16 24-24 44-21 15 2 22 9 32 7 9-2 15 3 19 9-6 10-14 14-24 14-7 0-12 7-20 8-8 1-14-5-23-4-9 1-16 7-24 2z" fill="#092019" opacity="0.45" transform="translate(0,4)"/>
      <path d="M8 52c8-16 24-24 44-21 15 2 22 9 32 7 9-2 15 3 19 9-6 10-14 14-24 14-7 0-12 7-20 8-8 1-14-5-23-4-9 1-16 7-24 2z" fill="url(#hub-rh-land)"/>
      <path d="M58 76c6-4 14-3 19 2-3 7-10 10-17 7-4-2-5-6-2-9Z" fill="url(#hub-rh-land)"/>
      <path d="M84 68c4-5 10-4 13 1-2 6-7 10-12 9-3-1-4-6-1-10Z" fill="#5e9a6b"/>
      <path d="M26 76c5-2 10 0 11 5-3 4-9 5-13 2-3-2-2-6 2-7Z" fill="#5e9a6b"/>
      <!-- Flight range radar ring -->
      <circle cx="32" cy="70" r="24" fill="#eab354" opacity="0.09" stroke="#eab354" stroke-width="1.2" stroke-dasharray="3 3"/>
      <circle cx="32" cy="70" r="14" fill="none" stroke="#ffd56b" stroke-width="0.9" opacity="0.45"/>
      <!-- Relay flight arc across 5 stops -->
      <path d="M26 72Q38 42 50 56T74 44Q86 30 96 36" fill="none" stroke="#0b1f18" stroke-width="4.2" opacity="0.35"/>
      <path d="M26 72Q38 42 50 56T74 44Q86 30 96 36" fill="none" stroke="url(#hub-rh-arc)" stroke-width="2.6" stroke-dasharray="4 3"/>
      <!-- Mini plane / jet heading toward target stop -->
      <g transform="translate(72,41) rotate(-32)">
        <path d="M8 0L-5-5-2.5 0-5 5Z" fill="#fff6de" stroke="#10251e" stroke-width="0.8"/>
      </g>
      <!-- 5 Stop pins -->
      <circle cx="26" cy="72" r="4.8" fill="#10251e" stroke="#fff6de" stroke-width="1.6"/>
      <circle cx="50" cy="56" r="4.2" fill="#eab354" stroke="#10251e" stroke-width="1.4"/>
      <circle cx="64" cy="49" r="3.6" fill="#ffd56b" stroke="#10251e" stroke-width="1.2"/>
      <circle cx="74" cy="44" r="3.6" fill="#ffd56b" stroke="#10251e" stroke-width="1.2"/>
      <g transform="translate(96,36)">
        <circle r="7.5" fill="#2cc27a" opacity="0.28"/>
        <circle r="5" fill="#17b26a" stroke="#fff6de" stroke-width="1.5"/>
        <path d="M-2 0l1.4 1.6 3-3.2" fill="none" stroke="#fffdf5" stroke-width="1.3"/>
      </g>
      <!-- Decorative brass compass badge -->
      <g transform="translate(22,26)">
        <circle r="10.5" fill="#10251e" stroke="#eab354" stroke-width="1.3"/>
        <path d="M0-7L2.1 0 0 7-2.1 0Z" fill="#eab354"/>
        <path d="M-7 0L0-2.1 7 0 0 2.1Z" fill="#f6efdc" opacity="0.85"/>
      </g>
    </g>
    <rect x="4" y="8" width="112" height="104" rx="16" fill="none" stroke="#eab354" stroke-width="1.8" opacity="0.65"/>`,
  'globe-hunt': `
    <defs>
      <linearGradient id="hub-gh-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2b4f41"/>
        <stop offset="100%" stop-color="#142921"/>
      </linearGradient>
      <radialGradient id="hub-gh-lens" cx="0.35" cy="0.32" r="0.72">
        <stop offset="0%" stop-color="#fff8e3"/>
        <stop offset="100%" stop-color="#e8d6a8"/>
      </radialGradient>
      <clipPath id="hub-gh-clip"><rect x="4" y="8" width="112" height="104" rx="16"/></clipPath>
    </defs>
    <g clip-path="url(#hub-gh-clip)" stroke="none">
      <rect x="4" y="8" width="112" height="104" fill="url(#hub-gh-bg)"/>
      <circle cx="56" cy="56" r="40" fill="none" stroke="#eab354" stroke-width="1" stroke-dasharray="3 4" opacity="0.35"/>
      <circle cx="56" cy="56" r="28" fill="none" stroke="#d8f0e2" stroke-width="0.9" opacity="0.22"/>
      <!-- Trivia Clue Dots -->
      <circle cx="24" cy="30" r="3" fill="#eab354" opacity="0.8"/>
      <circle cx="94" cy="28" r="2.4" fill="#fff6de" opacity="0.55"/>
      <circle cx="22" cy="86" r="2.4" fill="#7ec99b" opacity="0.65"/>
      <!-- Flight target arc -->
      <path d="M22 86Q52 72 86 38" fill="none" stroke="#f29d38" stroke-width="2" stroke-dasharray="4 3" opacity="0.85"/>
      <!-- Magnifier shadow + handle + brass rim -->
      <path d="M72 72L96 96" stroke="#0c1a15" stroke-width="11" stroke-linecap="round" opacity="0.5" transform="translate(2,4)"/>
      <path d="M71 71L95 95" stroke="#8f5b24" stroke-width="9" stroke-linecap="round"/>
      <path d="M71 71L95 95" stroke="#eab354" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="53" cy="53" r="26" fill="#0d1e18" opacity="0.4" transform="translate(2,4)"/>
      <circle cx="53" cy="53" r="26" fill="#eab354"/>
      <circle cx="53" cy="53" r="21.5" fill="url(#hub-gh-lens)"/>
      <!-- Crosshair & Question mark -->
      <path d="M53 34v5M53 67v5M34 53h5M67 53h5" stroke="#1d4739" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
      <path d="M46.5 46a7.2 7.2 0 1 1 11.4 5.8c-2.3 1.5-4.3 3-4.3 5.6" fill="none" stroke="#15352b" stroke-width="4.2" stroke-linecap="round"/>
      <circle cx="53.5" cy="64" r="2.7" fill="#b85636"/>
      <!-- Corner score badge -->
      <circle cx="88" cy="36" r="6.5" fill="#17b26a" stroke="#fff8e3" stroke-width="1.6"/>
      <path d="M85.2 36l1.9 2 3.8-4" fill="none" stroke="#fffdf5" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <rect x="4" y="8" width="112" height="104" rx="16" fill="none" stroke="#eab354" stroke-width="1.5" opacity="0.55"/>`,
  ppoppi: `
    <defs>
      <linearGradient id="hub-pp-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f2e2c4"/>
        <stop offset="100%" stop-color="#d7bc90"/>
      </linearGradient>
      <radialGradient id="hub-pp-candy" cx="0.38" cy="0.32" r="0.68">
        <stop offset="0%" stop-color="#f7c86b"/>
        <stop offset="65%" stop-color="#cf8a32"/>
        <stop offset="100%" stop-color="#945619"/>
      </radialGradient>
      <clipPath id="hub-pp-clip"><rect x="4" y="8" width="112" height="104" rx="16"/></clipPath>
    </defs>
    <g clip-path="url(#hub-pp-clip)" stroke="none">
      <rect x="4" y="8" width="112" height="104" fill="url(#hub-pp-bg)"/>
      <!-- Metal tin shadow + rim -->
      <circle cx="56" cy="64" r="37" fill="#3a2310" opacity="0.28"/>
      <circle cx="55" cy="61" r="36" fill="#6f7a7d" stroke="#2c3538" stroke-width="1.8"/>
      <circle cx="55" cy="61" r="32.5" fill="#9ea8ab"/>
      <!-- Dalgona sugar disc -->
      <circle cx="55" cy="61" r="29" fill="url(#hub-pp-candy)" stroke="#6e3b10" stroke-width="1.5"/>
      <circle cx="48" cy="48" r="12" fill="#ffe7ab" opacity="0.28"/>
      <!-- Stamped triangle groove -->
      <path d="M55 41L74 73H36Z" fill="#b97524" stroke="#63320a" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M55 44L70.5 70.5H39.5Z" fill="#e6a648" stroke="#ffe19e" stroke-width="0.9" opacity="0.85"/>
      <!-- Subtle tension crack line -->
      <path d="M74 73l5 4-1 5" fill="none" stroke="#522607" stroke-width="1.2" opacity="0.7"/>
      <!-- Steel sewing needle diagonal -->
      <g transform="translate(80,34) rotate(-38)">
        <rect x="-12" y="-1.5" width="38" height="3" rx="1.5" fill="#2c3538" opacity="0.32" transform="translate(2,4)"/>
        <path d="M-12 0L24-2v4Z" fill="#d9e0e3" stroke="#2d383b" stroke-width="0.9"/>
        <circle cx="26" cy="0" r="5" fill="#b8432d" stroke="#52190f" stroke-width="1.4"/>
        <circle cx="24.6" cy="-1.5" r="1.4" fill="#ffb8a6"/>
      </g>
    </g>
    <rect x="4" y="8" width="112" height="104" rx="16" fill="none" stroke="#8a5a26" stroke-width="1.5" opacity="0.45"/>`,
  'city-guesser': `
    <defs>
      <linearGradient id="hub-cg-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1e3c4c"/>
        <stop offset="68%" stop-color="#356275"/>
        <stop offset="100%" stop-color="#d8b57e"/>
      </linearGradient>
      <clipPath id="hub-cg-clip"><rect x="4" y="8" width="112" height="104" rx="16"/></clipPath>
    </defs>
    <g clip-path="url(#hub-cg-clip)" stroke="none">
      <rect x="4" y="8" width="112" height="104" fill="url(#hub-cg-sky)"/>
      <circle cx="88" cy="28" r="14" fill="#ffe6a8" opacity="0.88"/>
      <!-- Skyline silhouettes -->
      <path d="M4 112V68h14v-14h10v14h8v-26h18v18h10v-12h16v22h12v-16h12v18h12v40Z" fill="#17303d"/>
      <path d="M22 112V60h12v52Z M42 112V48h20v64Z M68 112V66h18v46Z M90 112V56h18v56Z" fill="#234657"/>
      <!-- Warm city windows -->
      <g fill="#f6cf7e">
        <rect x="46" y="54" width="4" height="4" rx="0.8"/><rect x="53" y="54" width="4" height="4" rx="0.8"/>
        <rect x="46" y="63" width="4" height="4" rx="0.8"/><rect x="53" y="63" width="4" height="4" rx="0.8"/>
        <rect x="46" y="72" width="4" height="4" rx="0.8"/><rect x="53" y="72" width="4" height="4" rx="0.8"/>
        <rect x="73" y="72" width="4" height="4" rx="0.8"/><rect x="79" y="72" width="4" height="4" rx="0.8"/>
        <rect x="26" y="66" width="3.5" height="3.5" rx="0.8"/><rect x="26" y="74" width="3.5" height="3.5" rx="0.8"/>
        <rect x="95" y="64" width="3.5" height="3.5" rx="0.8"/><rect x="101" y="64" width="3.5" height="3.5" rx="0.8"/>
      </g>
      <!-- Distance radar ellipse at base -->
      <ellipse cx="60" cy="96" rx="34" ry="8" fill="#eab354" opacity="0.24" stroke="#f6cf7e" stroke-width="1.2" stroke-dasharray="3 3"/>
      <ellipse cx="60" cy="96" rx="18" ry="4.5" fill="none" stroke="#fff6de" stroke-width="1" opacity="0.7"/>
      <!-- Vermilion drop pin -->
      <g transform="translate(60,44)">
        <path d="M0-24c-11 0-19 8.4-19 19 0 14 19 30 19 30s19-16 19-30c0-10.6-8-19-19-19Z" fill="#0d1d26" opacity="0.35" transform="translate(2,4)"/>
        <path d="M0-24c-11 0-19 8.4-19 19 0 14 19 30 19 30s19-16 19-30c0-10.6-8-19-19-19Z" fill="#c84b36" stroke="#fff6de" stroke-width="2"/>
        <circle cx="0" cy="-5" r="7.2" fill="#fff6de"/>
        <circle cx="0" cy="-5" r="3" fill="#c84b36"/>
      </g>
    </g>
    <rect x="4" y="8" width="112" height="104" rx="16" fill="none" stroke="#234657" stroke-width="1.5" opacity="0.5"/>`,
  'sushi-master': `
    <defs>
      <linearGradient id="hub-sm-wood" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ebd2ad"/>
        <stop offset="100%" stop-color="#c99f6d"/>
      </linearGradient>
      <linearGradient id="hub-sm-salmon" x1="0" y1="0" x2="1" y2="0.6">
        <stop offset="0%" stop-color="#f2845c"/>
        <stop offset="100%" stop-color="#cf4e32"/>
      </linearGradient>
      <clipPath id="hub-sm-clip"><rect x="4" y="8" width="112" height="104" rx="16"/></clipPath>
    </defs>
    <g clip-path="url(#hub-sm-clip)" stroke="none">
      <rect x="4" y="8" width="112" height="104" fill="url(#hub-sm-wood)"/>
      <path d="M4 34h112M4 64h112M4 90h112" stroke="#8a6034" stroke-width="0.9" opacity="0.18"/>
      <!-- Dark ceramic sushi board -->
      <rect x="14" y="42" width="92" height="54" rx="12" fill="#171412" opacity="0.28" transform="translate(0,4)"/>
      <rect x="14" y="40" width="92" height="54" rx="12" fill="#232c28" stroke="#131917" stroke-width="1.8"/>
      <rect x="19" y="45" width="82" height="44" rx="8" fill="none" stroke="#eab354" stroke-width="0.8" opacity="0.35"/>
      <!-- Chopsticks diagonal -->
      <path d="M36 18L102 36M44 12L108 32" stroke="#5c3618" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M36 18L102 36M44 12L108 32" stroke="#b57a3c" stroke-width="1.6" stroke-linecap="round"/>
      <!-- Salmon Nigiri -->
      <g transform="translate(24,52)">
        <rect x="0" y="12" width="46" height="18" rx="9" fill="#faf4e6" stroke="#d4c7ac" stroke-width="1"/>
        <path d="M-2 14c3-11 13-16 25-16s22 5 25 16c1 4-2 6-6 6H4c-4 0-7-2-6-6Z" fill="url(#hub-sm-salmon)"/>
        <path d="M10 1l-4 15M22-1l-3 17M34 1l-2 15" stroke="#ffd2be" stroke-width="2" opacity="0.65" stroke-linecap="round"/>
        <rect x="19" y="0" width="8" height="30" rx="1.5" fill="#1d2b22"/>
      </g>
      <!-- Maki roll + wasabi -->
      <g transform="translate(84,68)">
        <circle r="13.5" fill="#1c2a21" stroke="#0d1410" stroke-width="1.2"/>
        <circle r="10.2" fill="#faf4e6"/>
        <circle r="5" fill="#d95338"/>
        <circle cx="2" cy="-2" r="2" fill="#4f9966"/>
      </g>
      <circle cx="76" cy="52" r="5" fill="#6ab04c" stroke="#3c6e29" stroke-width="1"/>
      <circle cx="74.5" cy="50.5" r="1.4" fill="#c7e8a9"/>
    </g>
    <rect x="4" y="8" width="112" height="104" rx="16" fill="none" stroke="#6e4b25" stroke-width="1.5" opacity="0.45"/>`,
  'flag-map-quiz': `
    <defs>
      <linearGradient id="hub-fm-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1c4a3c"/>
        <stop offset="100%" stop-color="#102b22"/>
      </linearGradient>
      <clipPath id="hub-fm-clip"><rect x="4" y="8" width="112" height="104" rx="16"/></clipPath>
    </defs>
    <g clip-path="url(#hub-fm-clip)" stroke="none">
      <rect x="4" y="8" width="112" height="104" fill="url(#hub-fm-bg)"/>
      <!-- Subtle map contours -->
      <path d="M8 78c16-12 34-8 50-16s30-24 54-18v68H8Z" fill="#2c634f" opacity="0.72"/>
      <path d="M12 90c20-10 38-6 56-14s28-14 44-10v46H12Z" fill="#3f8064" opacity="0.65"/>
      <circle cx="24" cy="28" r="18" fill="#eab354" opacity="0.14"/>
      <!-- Secondary gold pennant flag -->
      <path d="M68 88V36" stroke="#f0d9a8" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M69 38c10-4 18 4 28 0v20c-10 4-18-4-28 0Z" fill="#eab354" stroke="#855612" stroke-width="1.2"/>
      <circle cx="83" cy="48" r="4" fill="#b8382c"/>
      <!-- Hero crimson-white flag -->
      <path d="M36 94V24" stroke="#0b1d17" stroke-width="5" stroke-linecap="round" opacity="0.4" transform="translate(2,3)"/>
      <path d="M36 94V24" stroke="#f6efdc" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="36" cy="22" r="4" fill="#eab354" stroke="#10251e" stroke-width="1"/>
      <path d="M38 26c11-5 21 5 35 0v14c-14 5-24-5-35 0Z" fill="#c9362b"/>
      <path d="M38 40c11-5 21 5 35 0v14c-14 5-24-5-35 0Z" fill="#f7f2e7"/>
      <path d="M38 26c11-5 21 5 35 0v28c-14 5-24-5-35 0Z" fill="none" stroke="#10251e" stroke-width="1" opacity="0.45"/>
      <!-- Pin ring on ground -->
      <ellipse cx="36" cy="94" rx="12" ry="3.8" fill="#eab354" opacity="0.45"/>
    </g>
    <rect x="4" y="8" width="112" height="104" rx="16" fill="none" stroke="#eab354" stroke-width="1.5" opacity="0.5"/>`,
  'congklak-challenge': `
    <defs>
      <linearGradient id="hub-ck-mat" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f2e1bf"/>
        <stop offset="100%" stop-color="#d8bc8a"/>
      </linearGradient>
      <linearGradient id="hub-ck-wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#a86836"/>
        <stop offset="50%" stop-color="#7c451f"/>
        <stop offset="100%" stop-color="#4e2912"/>
      </linearGradient>
      <linearGradient id="hub-ck-well" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2a1509"/>
        <stop offset="100%" stop-color="#4e2a15"/>
      </linearGradient>
      <clipPath id="hub-ck-clip"><rect x="4" y="8" width="112" height="104" rx="16"/></clipPath>
    </defs>
    <g clip-path="url(#hub-ck-clip)" stroke="none">
      <rect x="4" y="8" width="112" height="104" fill="url(#hub-ck-mat)"/>
      <!-- Subtle woven motif -->
      <path d="M4 26l18-18M24 112L116 20M4 72l64-64M64 112l52-52" stroke="#8b5d2b" stroke-width="0.9" opacity="0.16"/>
      <!-- Carved wooden board shadow + body -->
      <rect x="11" y="42" width="98" height="48" rx="22" fill="#2c1608" opacity="0.34"/>
      <rect x="10" y="38" width="100" height="48" rx="22" fill="url(#hub-ck-wood)" stroke="#3e1e0b" stroke-width="2"/>
      <!-- Wood grain highlight -->
      <path d="M26 43c22-2 46-2 68 0M24 81c24 2 48 2 72 0" fill="none" stroke="#e9ba7a" stroke-width="1" opacity="0.32"/>
      <!-- Left & right carved lumbung stores -->
      <ellipse cx="26" cy="62" rx="8.8" ry="15" fill="url(#hub-ck-well)" stroke="#c78b4a" stroke-width="1.3"/>
      <ellipse cx="94" cy="62" rx="8.8" ry="15" fill="url(#hub-ck-well)" stroke="#c78b4a" stroke-width="1.3"/>
      <!-- Seeds inside stores -->
      <circle cx="24" cy="67" r="2.7" fill="#f7eed3"/><circle cx="28" cy="69" r="2.5" fill="#e8a735"/><circle cx="26" cy="63" r="2.5" fill="#5da678"/>
      <circle cx="92" cy="68" r="2.7" fill="#f7eed3"/><circle cx="96" cy="66" r="2.6" fill="#d96b43"/><circle cx="94" cy="62" r="2.5" fill="#e8a735"/><circle cx="94" cy="72" r="2.4" fill="#5da678"/>
      <!-- 2x4 carved pits with glowing beads -->
      <g>
        <circle cx="44" cy="52" r="5.6" fill="url(#hub-ck-well)" stroke="#b57a3c" stroke-width="0.9"/>
        <circle cx="56" cy="52" r="5.6" fill="url(#hub-ck-well)" stroke="#b57a3c" stroke-width="0.9"/>
        <circle cx="68" cy="52" r="5.6" fill="url(#hub-ck-well)" stroke="#b57a3c" stroke-width="0.9"/>
        <circle cx="80" cy="52" r="5.6" fill="url(#hub-ck-well)" stroke="#b57a3c" stroke-width="0.9"/>
        <circle cx="44" cy="72" r="5.6" fill="url(#hub-ck-well)" stroke="#b57a3c" stroke-width="0.9"/>
        <circle cx="56" cy="72" r="5.6" fill="url(#hub-ck-well)" stroke="#b57a3c" stroke-width="0.9"/>
        <circle cx="68" cy="72" r="5.6" fill="url(#hub-ck-well)" stroke="#b57a3c" stroke-width="0.9"/>
        <circle cx="80" cy="72" r="5.6" fill="url(#hub-ck-well)" stroke="#b57a3c" stroke-width="0.9"/>
        <!-- Glossy seeds -->
        <circle cx="42.6" cy="52.6" r="2.2" fill="#f9f0d4"/><circle cx="45.8" cy="51.2" r="2" fill="#e8a735"/>
        <circle cx="55.2" cy="52.2" r="2.2" fill="#5da678"/><circle cx="58" cy="51.6" r="1.9" fill="#f9f0d4"/>
        <circle cx="67" cy="52.4" r="2.2" fill="#d96b43"/><circle cx="69.6" cy="51" r="1.9" fill="#e8a735"/>
        <circle cx="79.2" cy="52" r="2.2" fill="#f9f0d4"/><circle cx="81.6" cy="52.8" r="1.9" fill="#5da678"/>
        <circle cx="43.5" cy="71.6" r="2.1" fill="#e8a735"/><circle cx="46" cy="73" r="2" fill="#d96b43"/>
        <circle cx="56" cy="72" r="2.3" fill="#f9f0d4"/>
        <circle cx="66.8" cy="71.4" r="2.1" fill="#5da678"/><circle cx="69.4" cy="73" r="2" fill="#f9f0d4"/>
        <circle cx="79.2" cy="72.4" r="2.2" fill="#e8a735"/><circle cx="81.4" cy="71" r="1.9" fill="#d96b43"/>
      </g>
      <!-- Sowing motion arc & floating glossy seeds -->
      <path d="M56 36Q69 16 83 32" fill="none" stroke="#8a4d19" stroke-width="1.6" stroke-dasharray="3 3" opacity="0.72"/>
      <circle cx="56" cy="31" r="3.6" fill="#e8a735" stroke="#4c260e" stroke-width="1"/>
      <circle cx="54.8" cy="29.8" r="1.1" fill="#fff6de"/>
      <circle cx="70" cy="21" r="4.1" fill="#d96b43" stroke="#4c260e" stroke-width="1"/>
      <circle cx="68.6" cy="19.6" r="1.2" fill="#fff6de"/>
      <circle cx="83" cy="28" r="3.5" fill="#5da678" stroke="#2c3d2d" stroke-width="1"/>
      <circle cx="81.9" cy="26.9" r="1" fill="#fff6de"/>
    </g>
    <rect x="4" y="8" width="112" height="104" rx="16" fill="none" stroke="#5a3116" stroke-width="1.6" opacity="0.48"/>`,
  'grandmate-chess': `
    <defs>
      <linearGradient id="hub-gc-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#3a2314"/>
        <stop offset="100%" stop-color="#1e120a"/>
      </linearGradient>
      <linearGradient id="hub-gc-brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f6cf7e"/>
        <stop offset="100%" stop-color="#c3872e"/>
      </linearGradient>
      <clipPath id="hub-gc-clip"><rect x="4" y="8" width="112" height="104" rx="16"/></clipPath>
    </defs>
    <g clip-path="url(#hub-gc-clip)">
      <rect x="4" y="8" width="112" height="104" fill="url(#hub-gc-bg)"/>
      <!-- Inlaid walnut and parchment 4x4 board -->
      <g transform="translate(18,18)">
        <rect x="0" y="0" width="84" height="84" rx="6" fill="#5e3a20" stroke="#c3872e" stroke-width="2"/>
        <rect x="4" y="4" width="19" height="19" fill="#f0e2c6"/>
        <rect x="23" y="4" width="19" height="19" fill="#6f4729"/>
        <rect x="42" y="4" width="19" height="19" fill="#f0e2c6"/>
        <rect x="61" y="4" width="19" height="19" fill="#6f4729"/>
        <rect x="4" y="23" width="19" height="19" fill="#6f4729"/>
        <rect x="23" y="23" width="19" height="19" fill="#f0e2c6"/>
        <rect x="42" y="23" width="19" height="19" fill="#6f4729"/>
        <rect x="61" y="23" width="19" height="19" fill="#f0e2c6"/>
        <rect x="4" y="42" width="19" height="19" fill="#f0e2c6"/>
        <rect x="23" y="42" width="19" height="19" fill="#6f4729"/>
        <rect x="42" y="42" width="19" height="19" fill="#d9be6f"/>
        <rect x="61" y="42" width="19" height="19" fill="#6f4729"/>
        <rect x="4" y="61" width="19" height="19" fill="#6f4729"/>
        <rect x="23" y="61" width="19" height="19" fill="#f0e2c6"/>
        <rect x="42" y="61" width="19" height="19" fill="#6f4729"/>
        <rect x="61" y="61" width="19" height="19" fill="#f0e2c6"/>
      </g>
      <!-- Subtle movement arc -->
      <path d="M51 48Q64 33 78 44" fill="none" stroke="url(#hub-gc-brass)" stroke-width="2" stroke-dasharray="3 3" opacity="0.85"/>
      <!-- Original Grandmate Ivory King -->
      <g transform="translate(24,38) scale(0.76)">
        <path d="M29.5 5h5v6H40v4.5h-5.5V26h-5V15.5H24V11h5.5z" fill="#fbf6e8" stroke="#1e1710" stroke-width="2.6"/>
        <path d="M15.5 35v-8c0-6.5 6-10.5 11.5-7.5L32 24l5-4.5c5.5-3 11.5 1 11.5 7.5v8z" fill="#fbf6e8" stroke="#1e1710" stroke-width="2.6"/>
        <rect x="17" y="35" width="30" height="4.5" rx="2" fill="#fbf6e8" stroke="#1e1710" stroke-width="2.6"/>
        <path d="M20.5 39.5h23L48 54H16z" fill="#fbf6e8" stroke="#1e1710" stroke-width="2.6"/>
        <rect x="12" y="54" width="40" height="7" rx="2.5" fill="url(#hub-gc-brass)" stroke="#1e1710" stroke-width="2.4"/>
      </g>
      <!-- Original Grandmate Obsidian Knight -->
      <g transform="translate(55,44) scale(0.68)">
        <path d="M21 54C21 46 23 40 27 35L21 31 19 17 29 24C34 15 44 12 51 16 56 19 58 25 57 32 56 38 53 43 50 47 49 50 49 52 49 54z" fill="#231d17" stroke="#f6cf7e" stroke-width="2.4"/>
        <rect x="14" y="54" width="36" height="7" rx="2.5" fill="#231d17" stroke="#f6cf7e" stroke-width="2.2"/>
        <circle cx="48" cy="25" r="2.2" fill="#f6cf7e"/>
      </g>
    </g>
    <rect x="4" y="8" width="112" height="104" rx="16" fill="none" stroke="#c3872e" stroke-width="1.8" opacity="0.78"/>`,
};

export function hubArtHtml(id) {
  const body = HUB_ART[id] ?? HUB_ART.globeskip;
  return `<svg xmlns="${SVG_NS}" viewBox="0 0 120 120" class="hub-art-svg" fill="none" stroke="var(--art-ink)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}
