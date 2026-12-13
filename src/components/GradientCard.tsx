import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { brandFont, colors, radii, shadows, type GradientPair } from '../theme';

// Scattered "?" glyphs drawn faintly over card gradients.
const patternMarks = [
  { top: '6%', left: '8%', size: 42, rotate: '-18deg' },
  { top: '14%', left: '74%', size: 64, rotate: '14deg' },
  { top: '38%', left: '-2%', size: 88, rotate: '10deg' },
  { top: '46%', left: '82%', size: 38, rotate: '-24deg' },
  { top: '66%', left: '12%', size: 52, rotate: '22deg' },
  { top: '74%', left: '64%', size: 96, rotate: '-10deg' },
  { top: '2%', left: '42%', size: 30, rotate: '30deg' },
  { top: '88%', left: '38%', size: 44, rotate: '-14deg' },
] as const;

type GradientCardProps = {
  gradient: GradientPair;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  pattern?: boolean;
  tilt?: number;
  dimmed?: boolean;
  // Thick white playing-card border.
  outlined?: boolean;
};

// The gradient fills an absolutely positioned layer and the outline is a
// separate overlay drawn on top at the same radius — drawing the border on
// the gradient view itself leaves black corner gaps on Android, where the
// border's inner radius and the fill's clip radius don't quite agree.
export function GradientCard({
  gradient,
  children,
  style,
  pattern = false,
  tilt = 0,
  dimmed = false,
  outlined = false,
}: GradientCardProps) {
  return (
    <View
      style={[
        styles.card,
        tilt !== 0 && { transform: [{ rotate: `${tilt}deg` }] },
        style,
      ]}
    >
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.fill}
        pointerEvents="none"
      />
      {pattern ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {patternMarks.map((mark, index) => (
            <Text
              key={index}
              selectable={false}
              style={[
                styles.patternMark,
                brandFont(mark.size),
                {
                  top: mark.top,
                  left: mark.left,
                  transform: [{ rotate: mark.rotate }],
                },
              ]}
            >
              ?
            </Text>
          ))}
        </View>
      ) : null}
      {dimmed ? <View style={styles.dim} pointerEvents="none" /> : null}
      {children}
      {outlined ? <View style={styles.outline} pointerEvents="none" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    ...shadows.card,
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  outline: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 5,
    borderColor: colors.white,
    borderRadius: radii.lg,
  },
  patternMark: {
    position: 'absolute',
    color: 'rgba(255, 255, 255, 0.09)',
  },
  dim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(12, 12, 14, 0.38)',
  },
});
