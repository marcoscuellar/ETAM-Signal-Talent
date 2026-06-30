/* ============================================================================
   ETAM Design Tokens — single source of truth for the visual system.
   Mirrors the values specified in README.md / the .dc.html prototypes.
   ========================================================================== */

export const tokens = {
  // Surfaces
  paper: '#F8F8F4', // background / warm paper
  draft: '#FCFCFA', // draft sheet fill
  rowHover: '#F1F1EB', // row hover
  topResult: '#ECEBE2', // top-result fill
  dropActive: '#EFEFE9', // drag-over fill on the upload cell

  // Ink
  ink: '#2E3944', // primary ink / graphite (replaces pure black)
  steel: '#707A84', // secondary text / soft steel
  hairline: '#D9D9D2', // dust-gray dividers / hairlines

  // Signal accent — live/active indicators ONLY, never decorative
  oxide: '#A44A3F',
  oxideBorder: '#E3CFC9', // hairline border tinted toward oxide

  // Dark panel ground
  darkGround: '#2E3944',
  onDark: '#F8F8F4',
  onDarkMuted: '#AEB6BD',
  onDarkDivider: '#475360',
  onDarkOxide: '#E08C7D',

  // Type families
  ui: "'Inter Tight', sans-serif",
  mono: "'IBM Plex Mono', monospace"
};

/* Mono label convention: uppercase, tracked, steel. Pass overrides to taste. */
export function mono(overrides = {}) {
  return {
    fontFamily: tokens.mono,
    fontSize: 11,
    letterSpacing: '0.2em',
    color: tokens.steel,
    textTransform: 'uppercase',
    ...overrides
  };
}
