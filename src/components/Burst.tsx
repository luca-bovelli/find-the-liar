import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

type BurstProps = {
  colors: readonly string[];
  count?: number;
  radius?: number;
};

type Piece = {
  angle: number;
  distance: number;
  size: number;
  color: string;
  spin: number;
  round: boolean;
};

// One-shot radial particle explosion, centered on its parent. Mount it
// (with a key) to fire; it fades itself out.
export function Burst({ colors, count = 16, radius = 90 }: BurstProps) {
  const pieces = useMemo<Piece[]>(
    () =>
      Array.from({ length: count }, (_, index) => ({
        angle: (index / count) * Math.PI * 2 + Math.random() * 0.6,
        distance: radius * (0.55 + Math.random() * 0.45),
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        spin: (Math.random() - 0.5) * 4,
        round: Math.random() < 0.4,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 650,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View style={styles.stage} pointerEvents="none">
      {pieces.map((piece, index) => (
        <Animated.View
          key={index}
          style={{
            position: 'absolute',
            width: piece.size,
            height: piece.round ? piece.size : piece.size * 1.7,
            borderRadius: piece.round ? piece.size / 2 : 2,
            backgroundColor: piece.color,
            opacity: progress.interpolate({
              inputRange: [0, 0.6, 1],
              outputRange: [1, 1, 0],
            }),
            transform: [
              {
                translateX: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, Math.cos(piece.angle) * piece.distance],
                }),
              },
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, Math.sin(piece.angle) * piece.distance],
                }),
              },
              {
                rotate: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', `${piece.spin * 180}deg`],
                }),
              },
            ],
          }}
        />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
