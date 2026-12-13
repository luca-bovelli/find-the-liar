import { unstable_createElement } from 'react-native-web';

type EdgeGlassProps = {
  // Which screen edge the glass is pinned to. 'top' = strongest blur at
  // the top, decaying downward; 'bottom' mirrors it.
  edge: 'top' | 'bottom';
  // How far (px) the glass reaches past the bar's content edge.
  extension?: number;
};

// True progressive blur: several stacked backdrop-filter layers, each
// masked to a shrinking band, so the effective blur radius decays along
// the gradient. The color tint covers exactly the same span.
const LAYERS = [
  { blur: 1.5, to: 100 },
  { blur: 4, to: 78 },
  { blur: 9, to: 56 },
  { blur: 18, to: 36 },
];

function mask(edge: 'top' | 'bottom', to: number): string {
  const direction = edge === 'top' ? 'to bottom' : 'to top';
  const solid = Math.max(to - 24, 0);
  return `linear-gradient(${direction}, black 0%, black ${solid}%, transparent ${to}%)`;
}

export function EdgeGlass({ edge, extension = 36 }: EdgeGlassProps) {
  const anchor =
    edge === 'top'
      ? { top: 0, bottom: -extension }
      : { top: -extension, bottom: 0 };
  const tintDirection = edge === 'top' ? 'to bottom' : 'to top';

  return unstable_createElement('div', {
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      ...anchor,
      pointerEvents: 'none',
    },
    children: [
      ...LAYERS.map((layer, index) =>
        unstable_createElement('div', {
          key: `blur-${index}`,
          style: {
            position: 'absolute',
            inset: 0,
            backdropFilter: `blur(${layer.blur}px)`,
            WebkitBackdropFilter: `blur(${layer.blur}px)`,
            maskImage: mask(edge, layer.to),
            WebkitMaskImage: mask(edge, layer.to),
          },
        }),
      ),
      unstable_createElement('div', {
        key: 'tint',
        style: {
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(${tintDirection}, rgba(15, 15, 18, 0.82) 0%, rgba(15, 15, 18, 0.55) 45%, rgba(15, 15, 18, 0) 100%)`,
        },
      }),
    ],
  });
}
