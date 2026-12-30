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
    <circle cx="60" cy="62" r="43" fill="var(--art-soft)" stroke="none"/>
    <path d="M32 82C40 56 62 52 70 68 76 80 88 78 92 48" fill="none" stroke-dasharray="2 8"/>
    <circle cx="32" cy="82" r="6" fill="var(--art-accent)" stroke-width="2.4"/>
    <path d="M92 46V22" stroke-width="3"/>
    <path d="M92 24h18l-5 7 5 7H92Z" fill="var(--art-accent)" stroke-width="2.4"/>
    <circle cx="32" cy="34" r="10" fill="var(--art-paper)" stroke-width="2.4"/>
    <path d="M32 27l2 6 6 1-6 1.5L32 41l-2-5.5-6-1.5 6-1Z" fill="var(--art-accent)" stroke="none"/>`,
  'globe-hunt': `
    <circle cx="60" cy="60" r="43" fill="var(--art-soft)" stroke="none"/>
    <circle cx="52" cy="52" r="24" fill="var(--art-paper)" stroke-width="3.2"/>
    <path d="M70 70l18 18" stroke-width="6"/>
    <path d="M46 45a9 9 0 1 1 14 7c-2.6 1.8-4 3.4-4 6.4" fill="none" stroke="var(--art-accent)" stroke-width="4.4"/>
    <circle cx="56" cy="64" r="2.8" fill="var(--art-accent)" stroke="none"/>`,
  ppoppi: `
    <circle cx="58" cy="62" r="38" fill="var(--art-soft)" stroke="none"/>
    <circle cx="58" cy="62" r="32" fill="var(--art-paper)" stroke-width="3.2"/>
    <circle cx="58" cy="62" r="25" fill="none" stroke-width="1.6" opacity="0.45"/>
    <path d="M58 42L76 72H40Z" fill="var(--art-accent)" stroke-width="2.8"/>
    <path d="M92 24l17-12" stroke-width="3.4"/>
    <circle cx="90" cy="26" r="7" fill="var(--art-accent)" stroke-width="2.6"/>`,
  'city-guesser': `
    <circle cx="60" cy="62" r="43" fill="var(--art-soft)" stroke="none"/>
    <path d="M20 94h80" stroke-width="3.2"/>
    <rect x="26" y="64" width="18" height="30" fill="var(--art-paper)" stroke-width="2.8"/>
    <rect x="44" y="48" width="22" height="46" fill="var(--art-paper)" stroke-width="2.8"/>
    <rect x="66" y="70" width="16" height="24" fill="var(--art-paper)" stroke-width="2.8"/>
    <rect x="50" y="56" width="4" height="4" fill="var(--art-accent)" stroke="none"/>
    <rect x="57" y="56" width="4" height="4" fill="var(--art-accent)" stroke="none"/>
    <rect x="50" y="66" width="4" height="4" fill="var(--art-accent)" stroke="none"/>
    <rect x="57" y="66" width="4" height="4" fill="var(--art-accent)" stroke="none"/>
    <rect x="71" y="77" width="4" height="4" fill="var(--art-accent)" stroke="none"/>
    <path d="M55 12c-8 0-14 6-14 14 0 11 14 22 14 22s14-11 14-22c0-8-6-14-14-14Z" fill="var(--art-accent)" stroke-width="2.6"/>
    <circle cx="55" cy="26" r="5" fill="var(--art-paper)" stroke-width="2.2"/>`,
  'sushi-master': `
    <circle cx="60" cy="64" r="43" fill="var(--art-soft)" stroke="none"/>
    <path d="M70 22l34 26M78 14l30 24" stroke-width="3.2"/>
    <rect x="22" y="60" width="58" height="24" rx="12" fill="var(--art-paper)" stroke-width="2.8"/>
    <path d="M20 62c2-14 16-22 32-22 15 0 27 8 29 20 1 5-2 8-7 8H27c-5 0-8-2-7-6Z" fill="var(--art-accent)" stroke-width="2.8"/>
    <path d="M36 50l-5 14M50 46l-3 16M64 48l-2 14" stroke-width="2" opacity="0.6"/>
    <rect x="46" y="52" width="10" height="32" fill="var(--art-ink)" stroke="none"/>
    <circle cx="94" cy="86" r="14" fill="var(--art-paper)" stroke-width="2.8"/>
    <circle cx="94" cy="86" r="5" fill="var(--art-accent)" stroke="none"/>`,
  'flag-map-quiz': `
    <circle cx="60" cy="62" r="43" fill="var(--art-soft)" stroke="none"/>
    <path d="M30 94c8-4 14-2 21 1s15 4 22 0 14-5 22-1" fill="none" stroke-width="2.6"/>
    <path d="M42 24v66" stroke-width="4"/>
    <circle cx="42" cy="21" r="4.6" fill="var(--art-accent)" stroke-width="2.2"/>
    <path d="M44 28c12-5 20 5 33 0 5-2 10-1 14 1v25c-4-2-9-3-14-1-13 5-21-5-33 0Z" fill="var(--art-accent)" stroke-width="2.8"/>
    <path d="M44 40c12-5 20 5 33 0 5-2 10-1 14 1" stroke-width="2" opacity="0.55"/>`,
  'congklak-challenge': `
    <circle cx="60" cy="62" r="43" fill="var(--art-soft)" stroke="none"/>
    <rect x="12" y="40" width="96" height="44" rx="18" fill="var(--art-paper)" stroke-width="3"/>
    <ellipse cx="28" cy="62" rx="8" ry="13" fill="var(--art-soft)" stroke-width="2.6"/>
    <ellipse cx="92" cy="62" rx="8" ry="13" fill="var(--art-soft)" stroke-width="2.6"/>
    <circle cx="28" cy="68" r="2.4" fill="var(--art-accent)" stroke="none"/>
    <circle cx="92" cy="68" r="2.4" fill="var(--art-accent)" stroke="none"/>
    <circle cx="49" cy="52" r="5" fill="var(--art-paper)" stroke-width="2.4"/>
    <circle cx="63" cy="52" r="5" fill="var(--art-paper)" stroke-width="2.4"/>
    <circle cx="77" cy="52" r="5" fill="var(--art-paper)" stroke-width="2.4"/>
    <circle cx="49" cy="72" r="5" fill="var(--art-paper)" stroke-width="2.4"/>
    <circle cx="63" cy="72" r="5" fill="var(--art-paper)" stroke-width="2.4"/>
    <circle cx="77" cy="72" r="5" fill="var(--art-paper)" stroke-width="2.4"/>
    <circle cx="49" cy="52" r="2" fill="var(--art-accent)" stroke="none"/>
    <circle cx="63" cy="72" r="2" fill="var(--art-accent)" stroke="none"/>
    <circle cx="77" cy="52" r="2" fill="var(--art-accent)" stroke="none"/>
    <circle cx="49" cy="72" r="2" fill="var(--art-accent)" stroke="none"/>
    <circle cx="63" cy="52" r="2" fill="var(--art-accent)" stroke="none"/>
    <circle cx="77" cy="72" r="2" fill="var(--art-accent)" stroke="none"/>
    <circle cx="56" cy="24" r="3.4" fill="var(--art-accent)" stroke="none"/>
    <circle cx="68" cy="18" r="3.4" fill="var(--art-accent)" stroke="none"/>`,
};

export function hubArtHtml(id) {
  const body = HUB_ART[id] ?? HUB_ART.globeskip;
  return `<svg xmlns="${SVG_NS}" viewBox="0 0 120 120" class="hub-art-svg" fill="none" stroke="var(--art-ink)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}
