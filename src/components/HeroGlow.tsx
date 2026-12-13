import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, type GradientPair } from '../theme';

// Native builds: the hero's glow without the web's blur and mask. The page
// under it is black, so the colours fade along --glow-fade under a black
// layer instead (clear to 8.24 %, then the smooth step to 99.76 %).
function smoothStep(t: number): number {
  return t <= 0 ? 0 : t >= 1 ? 1 : 1 / (1 + Math.exp(1 / t - 1 / (1 - t)));
}
const STOPS = Array.from({ length: 33 }, (_, index) => ({
  at: 0.0824 + ((0.9976 - 0.0824) * index) / 32,
  color: `rgba(0, 0, 0, ${smoothStep(index / 32).toFixed(4)})`,
}));
const FADE_COLORS = ['rgba(0, 0, 0, 0)', ...STOPS.map((stop) => stop.color), colors.bg] as unknown as readonly [
  string,
  string,
  ...string[],
];
const FADE_LOCATIONS = [0, ...STOPS.map((stop) => stop.at), 1] as unknown as readonly [
  number,
  number,
  ...number[],
];

type HeroGlowProps = {
  gradient: GradientPair;
  frame: { top: number; left: number; right: number; height: number };
};

export function HeroGlow({ gradient, frame }: HeroGlowProps) {
  return (
    <View pointerEvents="none" style={[styles.glow, frame]}>
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, styles.colours]}
      />
      <LinearGradient colors={FADE_COLORS} locations={FADE_LOCATIONS} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
  },
  colours: {
    opacity: 0.5,
  },
});
