import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../theme';

// Fallboard's icons: drawn on a 24-unit grid with round caps and joins, every
// outline 1.5 px on screen whatever the icon's size (1.8 units at 20 px, as
// Fallboard's .round svg). The arrows, chevrons, close, more, play, share
// and import paths are Fallboard's own; the rest are drawn to match.

export type IconName =
  | 'back'
  | 'forward'
  | 'close'
  | 'more'
  | 'plus'
  | 'minus'
  | 'check'
  | 'settings'
  | 'play'
  | 'arrowUp'
  | 'share'
  | 'import'
  | 'edit'
  | 'repeat'
  | 'restore'
  | 'trash';

type Shape =
  | { kind: 'stroke'; d: string }
  | { kind: 'fill'; d: string }
  | { kind: 'dot'; cx: number; cy: number; r: number; fill?: boolean };

const shapes: Record<IconName, Shape[]> = {
  back: [{ kind: 'stroke', d: 'm14.5 5.5-6.5 6.5 6.5 6.5' }],
  forward: [{ kind: 'stroke', d: 'm9.5 5.5 6.5 6.5-6.5 6.5' }],
  close: [{ kind: 'stroke', d: 'M6.5 6.5l11 11M17.5 6.5l-11 11' }],
  more: [
    { kind: 'dot', cx: 5.5, cy: 12, r: 2, fill: true },
    { kind: 'dot', cx: 12, cy: 12, r: 2, fill: true },
    { kind: 'dot', cx: 18.5, cy: 12, r: 2, fill: true },
  ],
  plus: [{ kind: 'stroke', d: 'M12 5v14M5 12h14' }],
  minus: [{ kind: 'stroke', d: 'M5 12h14' }],
  check: [{ kind: 'stroke', d: 'm5 12.5 4.5 4.5L19 7.5' }],
  // two sliders, as Fallboard's player settings are sliders
  settings: [
    { kind: 'stroke', d: 'M4 7.5h8.5M18.5 7.5H20M4 16.5h1.5M11.5 16.5H20' },
    { kind: 'dot', cx: 15.5, cy: 7.5, r: 2.4 },
    { kind: 'dot', cx: 8.5, cy: 16.5, r: 2.4 },
  ],
  play: [{ kind: 'fill', d: 'M8.54 6 L18.93 12 L8.54 18 Z' }],
  arrowUp: [{ kind: 'stroke', d: 'M12 20V4M5.5 10.5 12 4l6.5 6.5' }],
  share: [{ kind: 'stroke', d: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5' }],
  import: [{ kind: 'stroke', d: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14' }],
  edit: [{ kind: 'stroke', d: 'M5 19h3.5L18.25 9.25a2.47 2.47 0 0 0-3.5-3.5L5 15.5V19ZM13.5 7l3.5 3.5' }],
  repeat: [{ kind: 'stroke', d: 'M4.5 11V9.5a3 3 0 0 1 3-3h12M16.5 3.5l3 3-3 3M19.5 13v1.5a3 3 0 0 1-3 3h-12M7.5 20.5l-3-3 3-3' }],
  restore: [{ kind: 'stroke', d: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9M4.5 4.5V9H9' }],
  trash: [{ kind: 'stroke', d: 'M4.5 7h15M9.5 7V5.5a1.5 1.5 0 0 1 1.5-1.5h2a1.5 1.5 0 0 1 1.5 1.5V7M6.5 7l.9 11.2a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8L17.5 7' }],
};

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  opacity?: number;
  // Line width in grid units; by default 1.5 px on screen. Fallboard's .btn
  // icons (18 px) keep the 20 px icons' 1.8 units.
  stroke?: number;
};

export function Icon({ name, size = 20, color = colors.t1, opacity = 1, stroke }: IconProps) {
  const strokeWidth = stroke ?? 36 / size;
  // Wrapped in a View so the icon is a positioned box on web, painted over
  // the glass layers beneath it rather than under them.
  return (
    <View pointerEvents="none" style={{ width: size, height: size, opacity }}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {shapes[name].map((shape, index) => {
          if (shape.kind === 'dot') {
            return (
              <Circle
                key={index}
                cx={shape.cx}
                cy={shape.cy}
                r={shape.r}
                fill={shape.fill ? color : 'none'}
                stroke={shape.fill ? 'none' : color}
                strokeWidth={strokeWidth}
              />
            );
          }
          if (shape.kind === 'fill') {
            // Fallboard's play triangle: filled, its corners rounded by a 2-unit stroke.
            return (
              <Path
                key={index}
                d={shape.d}
                fill={color}
                stroke={color}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            );
          }
          return (
            <Path
              key={index}
              d={shape.d}
              fill="none"
              stroke={color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}
      </Svg>
    </View>
  );
}
