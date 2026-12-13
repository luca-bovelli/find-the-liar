import { useEffect, type ReactNode } from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { startGlass } from '../glass/scene';
import { shadows } from '../theme';

type GlassProps = {
  children?: ReactNode;
  // Size, radius, padding and layout of the piece of glass. Its corner
  // radius is the glass's: the renderer draws it as a squircle.
  style?: StyleProp<ViewStyle>;
  // Glass meant for reading (menus, toasts, sheets) is calmed further, so
  // text holds up over whatever passes beneath (Fallboard's --glass-read).
  read?: boolean;
  elevation?: 'float' | 'pop' | 'none';
  pointerEvents?: ViewProps['pointerEvents'];
};

// Fallboard's glass material (.glass-material), drawn by Fallboard's own
// renderer (glass/fbglass.js): the page under it refracted through a lens
// with a rim of light, calmed so what's on it reads. Until it draws, or
// without WebGL, its CSS stands in: the page blurred and lifted under a grey
// fill (glass/scene.web.ts).
export function Glass({ children, style, read = false, elevation = 'float', pointerEvents }: GlassProps) {
  useEffect(() => startGlass(), []);
  const marks = { dataSet: { material: 'glass', glass: read ? 'read' : 'calm' } } as unknown as ViewProps;
  return (
    <View
      {...marks}
      pointerEvents={pointerEvents}
      style={[elevation !== 'none' && shadows[elevation], style]}
    >
      {children}
    </View>
  );
}
