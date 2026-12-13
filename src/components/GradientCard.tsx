import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { brandFont, colors, radii, shadows, squirclePath, type GradientPair } from '../theme';
import { Squircle } from './Squircle';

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

const OUTLINE = 5;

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

// The game's cards, cut to Fallboard's squircle (theme/squircle.ts) like
// its cards and covers. The shadow sits on an outer layer the squircle
// doesn't clip; the white border is the squircle's own outline, stroked
// twice its width so the half inside the card shows.
export function GradientCard({
  gradient,
  children,
  style,
  pattern = false,
  tilt = 0,
  dimmed = false,
  outlined = false,
}: GradientCardProps) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const flat = StyleSheet.flatten(style) ?? {};
  // layout goes on the card; the outer layer only carries the shadow and tilt
  const { margin, marginTop, marginBottom, marginLeft, marginRight, marginHorizontal, marginVertical, alignSelf, flex, ...cardStyle } = flat;
  const outer = { margin, marginTop, marginBottom, marginLeft, marginRight, marginHorizontal, marginVertical, alignSelf, flex };
  return (
    <View
      style={[
        styles.shadow,
        outer,
        tilt !== 0 && { transform: [{ rotate: `${tilt}deg` }] },
      ]}
    >
      <Squircle
        style={[styles.card, cardStyle, flex !== undefined && styles.grow]}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setSize((current) =>
            current && current.w === width && current.h === height ? current : { w: width, h: height },
          );
        }}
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
        {outlined && size ? (
          <Svg
            pointerEvents="none"
            width={size.w}
            height={size.h}
            style={styles.fill}
          >
            <Path
              d={squirclePath(size.w, size.h, Math.min(radii.lg, size.w / 2, size.h / 2))}
              fill="none"
              stroke={colors.white}
              strokeWidth={OUTLINE * 2}
            />
          </Svg>
        ) : null}
      </Squircle>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: radii.lg,
    ...shadows.card,
  },
  card: {
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  grow: {
    flex: 1,
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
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
