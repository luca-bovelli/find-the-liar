import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions } from 'react-native';
import { gradients } from '../theme';

const PIECE_COUNT = 54;
const confettiColors = gradients.presets.flat();

type Piece = {
  startX: number;
  drift: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  spin: number;
  round: boolean;
};

function makePieces(width: number): Piece[] {
  return Array.from({ length: PIECE_COUNT }, () => ({
    startX: Math.random() * width,
    drift: (Math.random() - 0.5) * 160,
    size: 7 + Math.random() * 7,
    color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
    delay: Math.random() * 500,
    duration: 2300 + Math.random() * 1300,
    spin: (Math.random() - 0.5) * 8,
    round: Math.random() < 0.3,
  }));
}

export function Confetti({ delay = 0 }: { delay?: number }) {
  const { width, height } = useWindowDimensions();
  const pieces = useMemo(() => makePieces(width), [width]);
  const progress = useRef(pieces.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const animations = pieces.map((piece, index) =>
      Animated.timing(progress[index], {
        toValue: 1,
        duration: piece.duration,
        delay: delay + piece.delay,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    );
    const batch = Animated.parallel(animations);
    batch.start();
    return () => batch.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map((piece, index) => {
        const translateY = progress[index].interpolate({
          inputRange: [0, 1],
          outputRange: [-60, height + 60],
        });
        const translateX = progress[index].interpolate({
          inputRange: [0, 1],
          outputRange: [0, piece.drift],
        });
        const rotate = progress[index].interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', `${piece.spin * 360}deg`],
        });
        const opacity = progress[index].interpolate({
          inputRange: [0, 0.75, 1],
          outputRange: [1, 1, 0],
        });
        return (
          <Animated.View
            key={index}
            style={{
              position: 'absolute',
              top: 0,
              left: piece.startX,
              width: piece.size,
              height: piece.round ? piece.size : piece.size * 1.9,
              borderRadius: piece.round ? piece.size / 2 : 2,
              backgroundColor: piece.color,
              opacity,
              transform: [{ translateY }, { translateX }, { rotate }],
            }}
          />
        );
      })}
    </Animated.View>
  );
}
