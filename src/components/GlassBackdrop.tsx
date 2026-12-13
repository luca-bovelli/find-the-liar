import { StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';

// Native stand-in for Fallboard's backdrop filter (blur 8 px). The web build
// has its own file with the real CSS filter.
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
