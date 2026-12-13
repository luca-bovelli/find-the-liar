import { StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';

// Native stand-in for Fallboard's --glass-filter (blur 8 px, lifted).
export function GlassBackdrop() {
  return (
    <BlurView
      intensity={28}
      tint="dark"
      experimentalBlurMethod="dimezisBlurView"
      style={StyleSheet.absoluteFill}
    />
  );
}
