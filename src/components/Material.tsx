import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';

type MaterialProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  // Higher = more opaque tint over the blur (for text legibility).
  tintOpacity?: number;
};

// iOS-style translucent material: real backdrop blur where the platform
// supports it (iOS, web, Android via the experimental method) with a dark
// tint on top. Falls back to a semi-opaque surface elsewhere.
export function Material({ children, style, tintOpacity = 0.62 }: MaterialProps) {
  return (
    <View style={[styles.wrap, style]}>
      <BlurView
        intensity={50}
        tint="dark"
        experimentalBlurMethod="dimezisBlurView"
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: `rgba(44, 44, 52, ${tintOpacity})` },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
  },
});
