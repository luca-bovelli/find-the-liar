import type { TextStyle } from 'react-native';

export const colors = {
  // Near-black so the raised surfaces actually read as elevated.
  bg: '#0F0F12',
  surface: '#1E1E24',
  surfaceRaised: '#27272F',
  ink: '#F5F5F7',
  inkMuted: '#9C9CA8',
  inkFaint: '#63636E',
  line: '#2E2E36',
  danger: '#FF5C7A',
  success: '#43D9A3',
  white: '#FFFFFF',
  black: '#0C0C0E',
  // The app-wide tint (iOS-style): interactive text, checkmarks, accents.
  // Amber, deliberately NOT the coral/red family — red reads as
  // destructive, which stays reserved for `danger`.
  accent: '#FF9F43',
  // Hairline separators inside grouped lists.
  separator: 'rgba(255, 255, 255, 0.09)',
  // iOS segmented-control chrome.
  segmentTrack: 'rgba(120, 120, 128, 0.22)',
  segmentActive: '#636366',
};

// Two-stop gradients used for player cards, category art and buttons.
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

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radii = {
  sm: 12,
  md: 18,
  lg: 24,
  pill: 999,
  // iOS inset-grouped lists and controls.
  group: 12,
  control: 9,
};

export type FontWeight = 400 | 500 | 600 | 700;

const jostFamilies: Record<FontWeight, string> = {
  400: 'Jost_400Regular',
  500: 'Jost_500Medium',
  600: 'Jost_600SemiBold',
  700: 'Jost_700Bold',
};

// Brand type: Jost at -4% tracking, applied everywhere through this helper.
export function font(size: number, weight: FontWeight = 400): TextStyle {
  return {
    fontFamily: jostFamilies[weight],
    fontSize: size,
    letterSpacing: -0.04 * size,
  };
}

// Removes the browser focus ring on web (its default outline-style "auto"
// draws a ring even at width 0); ignored on native.
export const webInputReset = {
  outlineWidth: 0,
  outlineStyle: 'solid',
} as const;

export const shadows = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 6,
  },
};
