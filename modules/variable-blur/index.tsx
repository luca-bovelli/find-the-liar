import type { ComponentType, ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';

export type VariableBlurProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  // Band heights in dp measured from the top/bottom edges of this view;
  // blur radius ramps from 0 at the band's inner edge to maxRadius at
  // the view edge.
  topHeight?: number;
  bottomHeight?: number;
  maxRadius?: number;
};

// True per-pixel variable blur (AGSL RuntimeShader via RenderEffect) is
// Android 13+. Everywhere else this renders a plain passthrough View and
// the EdgeGlass fallbacks handle the visuals.
export const variableBlurSupported =
  Platform.OS === 'android' && Number(Platform.Version) >= 33;

let NativeView: ComponentType<VariableBlurProps> | null = null;
if (variableBlurSupported) {
  // Loaded lazily so non-Android platforms never touch the native module.
  const { requireNativeViewManager } =
    require('expo-modules-core') as typeof import('expo-modules-core');
  NativeView = requireNativeViewManager<VariableBlurProps>('VariableBlur');
}

export function VariableBlurContainer({
  children,
  style,
  topHeight = 0,
  bottomHeight = 0,
  maxRadius = 20,
}: VariableBlurProps) {
  if (NativeView) {
    return (
      <NativeView
        style={style}
        topHeight={topHeight}
        bottomHeight={bottomHeight}
        maxRadius={maxRadius}
      >
        {children}
      </NativeView>
    );
  }
  return <View style={style}>{children}</View>;
}
