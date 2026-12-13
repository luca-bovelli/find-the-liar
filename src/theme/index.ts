import { Easing, Platform, type TextStyle } from 'react-native';

// The design system is Fallboard's (dist/index.html :root in
// luca-bovelli/fallboard): a black page, flat content, and every control a
// piece of glass floating over it. Names follow its CSS variables.

export * from './tokens';

export const motion = {
  press: 120,
  state: 180,
  move: 280,
  fade: 350,
  page: 500, // a page sliding in or out, as iOS does
  ease: Easing.bezier(0.32, 0.72, 0, 1),
};

export const shadows = {
  // a control floating over the content
  float: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.36,
    shadowRadius: 18,
    elevation: 8,
  },
  // a menu, sheet or dialog over that
  pop: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 28 },
    shadowOpacity: 0.5,
    shadowRadius: 45,
    elevation: 24,
  },
  // the game's cards
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 6,
  },
};

export const radii = {
  lg: 24, // the game's cards
  pill: 999,
};

export type FontWeight = 400 | 500 | 600 | 650 | 700;

// Fallboard's --font: the platform's own UI face (SF Pro on Apple devices).
const systemFamily = Platform.select({
  web: '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, "Segoe UI", system-ui, sans-serif',
  default: undefined,
});

// Large type tightens a little, as Fallboard's titles (-0.02em) and headings (-0.01em) do.
function tracking(size: number): number {
  if (size >= 28) return -0.02 * size;
  if (size >= 15) return -0.01 * size;
  return 0;
}

export function font(size: number, weight: FontWeight = 400): TextStyle {
  // 650 is Fallboard's heading weight; native platforms only take hundreds.
  const fontWeight = (
    Platform.OS === 'web' ? String(weight) : String(weight === 650 ? 600 : weight)
  ) as TextStyle['fontWeight'];
  return {
    fontFamily: systemFamily,
    fontSize: size,
    fontWeight,
    letterSpacing: tracking(size),
  };
}

// The game's own lettering (the "?" marks on its cards) keeps the original
// brand face, Jost Bold.
export function brandFont(size: number): TextStyle {
  return { fontFamily: 'Jost_700Bold', fontSize: size, letterSpacing: -0.04 * size };
}

// Removes the browser focus ring on web (its default outline-style "auto"
// draws a ring even at width 0); ignored on native.
export const webInputReset = {
  outlineWidth: 0,
  outlineStyle: 'solid',
} as const;
