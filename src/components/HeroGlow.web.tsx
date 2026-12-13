import { unstable_createElement } from 'react-native-web';
import type { GradientPair } from '../theme';

// Fallboard's .hero-glow, as its CSS draws it: the colours blurred 70 px and
// saturated, at half strength, masked by --glow-fade (clear to 8.24 %, then
// the smooth step to 99.76 %). The mask also cuts off the blur's spill at
// the glow's edges.
function smoothStep(t: number): number {
  return t <= 0 ? 0 : t >= 1 ? 1 : 1 / (1 + Math.exp(1 / t - 1 / (1 - t)));
}
const GLOW_FADE = `linear-gradient(to bottom, ${Array.from({ length: 33 }, (_, index) => {
  const at = 8.24 + ((99.76 - 8.24) * index) / 32;
  return `rgb(0 0 0 / ${(1 - smoothStep(index / 32)).toFixed(4)}) ${at.toFixed(2)}%`;
}).join(', ')})`;

type HeroGlowProps = {
  gradient: GradientPair;
  frame: { top: number; left: number; right: number; height: number };
};

export function HeroGlow({ gradient, frame }: HeroGlowProps) {
  return unstable_createElement('div', {
    'aria-hidden': true,
    style: {
      position: 'absolute',
      ...frame,
      backgroundImage: `linear-gradient(to bottom right, ${gradient[0]}, ${gradient[1]})`,
      filter: 'blur(70px) saturate(1.2)',
      opacity: 0.5,
      pointerEvents: 'none',
      WebkitMaskImage: GLOW_FADE,
      maskImage: GLOW_FADE,
    },
  });
}
