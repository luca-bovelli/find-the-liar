import { useState } from 'react';
import { Platform, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';
import { SQUIRCLE_UNDER, squirclePath } from '../theme';

// A card, tile or cover in Fallboard's squircle (theme/squircle.ts). On the
// web it is clipped to the squircle, made once per size and radius, its
// border-radius 0.8 of itself under it (library.js shapeSquircle); iOS draws
// the same continuous corner itself (borderCurve); Android keeps the round
// corner. Its border-radius in `style` is the squircle's corner.
export function Squircle({ style, onLayout, children, ...rest }: ViewProps) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const radius = StyleSheet.flatten(style)?.borderRadius;
  let shaped: ViewStyle | null = null;
  if (Platform.OS === 'web' && size && typeof radius === 'number' && radius > 0) {
    const r = +Math.min(radius, size.w / 2, size.h / 2).toFixed(2);
    shaped = {
      borderRadius: r * SQUIRCLE_UNDER,
      clipPath: `path('${squirclePath(size.w, size.h, r)}')`,
    } as ViewStyle;
  }
  return (
    <View
      {...rest}
      onLayout={(event) => {
        onLayout?.(event);
        if (Platform.OS !== 'web') return;
        const { width, height } = event.nativeEvent.layout;
        setSize((current) =>
          current && current.w === width && current.h === height ? current : { w: width, h: height },
        );
      }}
      style={[style, Platform.OS === 'ios' && styles.continuous, shaped]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  continuous: {
    borderCurve: 'continuous',
  },
});
