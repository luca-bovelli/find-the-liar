import { useEffect, useRef, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type FlipCardProps = {
  front: ReactNode;
  back: ReactNode;
  flipped: boolean;
  onPressFront?: () => void;
  onFlipComplete?: () => void;
  tilt?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function FlipCard({
  front,
  back,
  flipped,
  onPressFront,
  onFlipComplete,
  tilt = 0,
  style,
  accessibilityLabel,
}: FlipCardProps) {
  const progress = useRef(new Animated.Value(flipped ? 1 : 0)).current;

  useEffect(() => {
    const animation = Animated.spring(progress, {
      toValue: flipped ? 1 : 0,
      friction: 8,
      tension: 12,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && flipped) {
        onFlipComplete?.();
      }
    });
    return () => animation.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flipped]);

  const frontRotation = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });
  const backRotation = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  return (
    <Pressable
      accessibilityRole={flipped ? undefined : 'button'}
      accessibilityLabel={accessibilityLabel}
      disabled={flipped || !onPressFront}
      onPress={onPressFront}
      style={[styles.container, tilt !== 0 && { transform: [{ rotate: `${tilt}deg` }] }, style]}
    >
      <Animated.View
        pointerEvents={flipped ? 'none' : 'auto'}
        style={[
          styles.face,
          { transform: [{ perspective: 1200 }, { rotateY: frontRotation }] },
        ]}
      >
        {front}
      </Animated.View>
      <Animated.View
        pointerEvents={flipped ? 'auto' : 'none'}
        style={[
          styles.face,
          { transform: [{ perspective: 1200 }, { rotateY: backRotation }] },
        ]}
      >
        {back}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  face: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backfaceVisibility: 'hidden',
  },
});
