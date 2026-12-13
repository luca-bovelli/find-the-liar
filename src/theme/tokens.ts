// Plain design tokens, with no React Native imports, so Node scripts (the
// PWA build) can read them too. The theme (./index.ts) re-exports them.

export const colors = {
  // the page and its greys: text, secondary text, a light wash and its dark twin
  bg: '#000000',
  t1: '#F5F5F7',
  t2: '#A1A1A8',
  fill: 'rgba(255, 255, 255, 0.15)',
  fillInk: 'rgba(0, 0, 0, 0.15)',
  focus: '#0A84FF',
  // Fallboard's "now" red: destructive actions and the liar.
  danger: '#F0475A',
  white: '#FFFFFF',
  // flat surfaces on the page (secondary buttons, cards, cover tiles)
  lane: '#121317',
  // hairlines between rows
  grid2: '#2B2D33',
  // the glass material where it can't be drawn (no WebGL, Increase
  // Contrast, native): the page behind it blurred and lifted under this fill
  glassFill: 'rgba(76, 76, 76, 0.42)',
  glassFilter: 'blur(8px) saturate(150%) brightness(1.08)',
  // Increase Contrast: solid glass with an outline
  glassSolid: '#202023',
  glassOutline: '#85858D',
};

// What shows through the glass, calmed so labels hold up over what passes
// beneath; surfaces meant for reading (menus, toasts, sheets) calmed further.
export const glassFilters = {
  calm: 'contrast(0.8) brightness(0.72)',
  read: 'contrast(0.6) brightness(0.5)',
};

// Depth: a control floating over the page, a menu over that, a knob on a
// track (Fallboard's --shadow-float, --shadow-pop, --shadow-knob).
export const shadowCSS = {
  float: '0 10px 36px rgba(0, 0, 0, 0.36)',
  pop: '0 28px 90px rgba(0, 0, 0, 0.5), 0 10px 36px rgba(0, 0, 0, 0.36)',
  knob: '0 1px 5px rgba(0, 0, 0, 0.45), 0 0 0 0.5px rgba(0, 0, 0, 0.2)',
  // a page sliding over another
  over: '-12px 0 40px rgba(0, 0, 0, 0.55)',
};

// fades: an unselected label or icon, disabled, the faintest readout
export const opacity = {
  inactive: 0.64,
  dim: 0.4,
  faint: 0.2,
};

export const type = {
  title: 32, // large page titles
  h: 20, // section headings
  card: 18, // a name on a card
  field: 16, // text fields (iOS zooms into anything smaller)
  l: 15, // titles: rows, menus, the bar
  m: 14, // labels, buttons, values
  s: 13, // secondary text
  xs: 11, // small print
};

export const layout = {
  edge: 16,
  gap: 8,
  control: 44, // every control, the round glass buttons at a page's corners among them
  play: 56, // the white main action
  cover: 44, // a cover (avatar, pack emoji) in a list
  rCover: 8, // its corner
  // the content column runs edge to edge until `columnBreak`, then stops at `contentMax`
  contentMax: 720,
  columnBreak: 872,
  rCard: 18,
  rRow: 14,
  rMenu: 22,
  rContinue: 22, // a round button's, a big cover's corner: half a control
  sheetW: 360, // a menu's width
  pressGrow: 2, // how much a pressed control grows on its longer side
  pressHold: 140, // a press shows at least this long, so a quick tap is seen
};

// The space the floating top controls take: clear of them, content starts here.
export const underTop = layout.edge + layout.control + layout.edge;

// Two-stop gradients used for player cards and the cards of the game.
export const gradients = {
  presets: [
    ['#FF6B6B', '#FF9F43'],
    ['#7C5CFF', '#4FC3FF'],
    ['#2FD08C', '#38BDF8'],
    ['#FF7AC6', '#9F6BFF'],
    ['#FFB03A', '#FF5E62'],
    ['#40C9A2', '#A2E85B'],
    ['#5B8CFF', '#8B5CF6'],
    ['#FF8E53', '#FE6B8B'],
  ],
  cta: ['#FF6B6B', '#FF9F43'],
  reveal: ['#FF5E7A', '#FF2E63'],
} as const;

export type GradientPair = readonly [string, string];

export function gradientFor(seed: string): GradientPair {
  const sum = [...seed].reduce((total, character) => total + character.charCodeAt(0), 0);
  const preset = gradients.presets[sum % gradients.presets.length];
  return [preset[0], preset[1]];
}

// How a gradient color looks underneath GradientCard's `dimmed` overlay
// (rgba(12, 12, 14, 0.38)) — for UI that must match the flipped card.
export function dimmedCardColor(hex: string): string {
  const value = parseInt(hex.slice(1), 16);
  const blend = (channel: number, overlay: number) =>
    Math.round(channel * 0.62 + overlay * 0.38);
  const r = blend((value >> 16) & 255, 12);
  const g = blend((value >> 8) & 255, 12);
  const b = blend(value & 255, 14);
  return `rgb(${r}, ${g}, ${b})`;
}
