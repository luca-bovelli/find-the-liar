import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';
import { reduceMotion } from '../reduceMotion';
import { motion } from '../theme';

type FadeInViewProps = {
  children: ReactNode;
  delay?: number;
  // Vertical distance the content drifts in from.
  offset?: number;
  style?: StyleProp<ViewStyle>;
};

// Fallboard's entrance (.lib-page.is-entering, lib-rise): what appears
// fades in rising 12 px, over 280 ms on its curve. The game's reveals
// stagger it.
export function FadeInView({ children, delay = 0, offset = 12, style }: FadeInViewProps) {
  const progress = useRef(new Animated.Value(reduceMotion() ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion()) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      delay,
      duration: motion.move,
      easing: motion.ease,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [offset, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
