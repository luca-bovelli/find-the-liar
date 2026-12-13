import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { colors, shadows } from '../theme';
import { GlassBackdrop } from './GlassBackdrop';

type GlassProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  read?: boolean;
  elevation?: 'float' | 'pop' | 'none';
  pointerEvents?: ViewProps['pointerEvents'];
};

// Native builds: Fallboard's glass as it shows without WebGL (its
// .glass-material CSS): what's behind blurred and lifted under a grey fill.
// The web build draws the real material (Glass.web.tsx).
export function Glass({ children, style, elevation = 'float', pointerEvents }: GlassProps) {
  const radius = StyleSheet.flatten(style)?.borderRadius ?? 0;
  return (
    <View pointerEvents={pointerEvents} style={[elevation !== 'none' && shadows[elevation], style]}>
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}
      >
        <GlassBackdrop />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.glassFill }]} />
      </View>
      {children}
    </View>
  );
}
