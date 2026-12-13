import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, shadows } from '../theme';
import { GlassBackdrop } from './GlassBackdrop';

type GlassProps = {
  children?: ReactNode;
  // Size, radius, padding and layout of the piece of glass. Its corner
  // radius also rounds the blur and the rim.
  style?: StyleProp<ViewStyle>;
  // Glass meant for reading (menus, sheets, dialogs) is calmed further, so
  // text holds up over whatever passes beneath.
  read?: boolean;
  elevation?: 'float' | 'pop' | 'none';
};

// Fallboard's glass material (.glass-material): the content behind it
// blurred and lifted, a grey fill over that, and a faint rim. Controls float
// on it over the flat page.
export function Glass({ children, style, read = false, elevation = 'float' }: GlassProps) {
  const radius = StyleSheet.flatten(style)?.borderRadius ?? 0;
  return (
    <View style={[elevation !== 'none' && shadows[elevation], style]}>
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}
      >
        <GlassBackdrop />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: read ? colors.glassReadFill : colors.glassFill },
          ]}
        />
      </View>
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: radius, borderWidth: 1, borderColor: colors.glassRim },
        ]}
      />
      {children}
    </View>
  );
}
