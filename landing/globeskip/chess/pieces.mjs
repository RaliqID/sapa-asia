/**
 * Original Grandmate piece set (GM-007d) ported from C:\Users\raso8\projects\grandmate.
 * Minimal geometric coat-of-arms SVG glyphs on a 64x64 viewBox. Zero Unicode, zero third-party sets.
 */

const PLINTH_WIDE = '<rect x="12" y="54" width="40" height="7" rx="2.5" />';

const GLYPHS = Object.freeze({
  p: {
    body: '<circle cx="32" cy="24" r="7.5" /><rect x="23" y="33" width="18" height="4" rx="2" /><path d="M25 37h14l3.5 17h-21z" /><rect x="18" y="54" width="28" height="7" rx="2.5" />',
    detail: '',
  },
  r: {
    body: '<path d="M17 10h7v6h5v-6h6v6h5v-6h7v14H17z" /><rect x="21" y="24" width="22" height="6" rx="1.5" /><path d="M23 30h18l4 24H19z" /><rect x="14" y="54" width="36" height="7" rx="2.5" />',
    detail: '<line x1="21" y1="44" x2="43" y2="44" />',
  },
  b: {
    body: '<circle cx="32" cy="8" r="3" /><path d="M32 12c5.5 4.5 9.5 10.5 9.5 16.5 0 4.5-2.5 8-5.5 10.5H28c-3-2.5-5.5-6-5.5-10.5C22.5 22.5 26.5 16.5 32 12z" /><rect x="22" y="39" width="20" height="4.5" rx="2" /><path d="M24.5 43.5h15L43 54H21z" /><rect x="15" y="54" width="34" height="7" rx="2.5" />',
    detail: '<line x1="36" y1="20" x2="28" y2="29" />',
  },
  n: {
    body: '<path d="M21 54C21 46 23 40 27 35L21 31 19 17 29 24C34 15 44 12 51 16 56 19 58 25 57 32 56 38 53 43 50 47 49 50 49 52 49 54z" /><rect x="14" y="54" width="36" height="7" rx="2.5" />',
    detail: '<path d="M31 32c4-5 9-8 14-9" fill="none" /><circle cx="48" cy="25" r="1.8" />',
  },
  q: {
    body: `<circle cx="17" cy="14" r="2.6" /><circle cx="32" cy="8" r="3.2" /><circle cx="47" cy="14" r="2.6" /><path d="M14 34l2-18 8 10 8-16 8 16 8-10 2 18z" /><rect x="17" y="34" width="30" height="4.5" rx="2" /><path d="M20.5 38.5h23L48 54H16z" />${PLINTH_WIDE}`,
    detail: '<circle cx="26" cy="45" r="1.3" /><circle cx="32" cy="45" r="1.3" /><circle cx="38" cy="45" r="1.3" />',
  },
  k: {
    body: `<path d="M29.5 5h5v6H40v4.5h-5.5V26h-5V15.5H24V11h5.5z" /><path d="M15.5 35v-8c0-6.5 6-10.5 11.5-7.5L32 24l5-4.5c5.5-3 11.5 1 11.5 7.5v8z" /><rect x="17" y="35" width="30" height="4.5" rx="2" /><path d="M20.5 39.5h23L48 54H16z" />${PLINTH_WIDE}`,
    detail: '<line x1="22" y1="46" x2="42" y2="46" />',
  },
});

export function pieceSvgHtml(color, kind, extraClass = '') {
  const glyph = GLYPHS[kind];
  if (!glyph) return '';
  const cls = ['gm-piece', `gm-piece--${color}`, extraClass].filter(Boolean).join(' ');
  const detail = glyph.detail ? `<g class="gm-piece__detail">${glyph.detail}</g>` : '';
  return `<svg viewBox="0 0 64 64" class="${cls}" aria-hidden="true" focusable="false"><g class="gm-piece__body">${glyph.body}</g>${detail}</svg>`;
}
