import { useRef } from 'react';
import {
  Animated,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type PressableScaleProps = PressableProps & {
  // Visual styles go on the inner animated view, not the Pressable itself.
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
};

// Shared touch feedback: everything tappable squishes down with a spring
// instead of snapping between two static styles.
export function PressableScale({
  style,
  scaleTo = 0.94,
  disabled,
  children,
  onPressIn,
  onPressOut,
  ...pressableProps
}: PressableScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const springTo = (toValue: number) =>
    Animated.spring(scale, {
      toValue,
      speed: 40,
      bounciness: 5,
      useNativeDriver: true,
    }).start();

  return (
    <Pressable
      {...pressableProps}
      disabled={disabled}
      onPressIn={(event) => {
        if (!disabled) {
          springTo(scaleTo);
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        springTo(1);
        onPressOut?.(event);
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children as React.ReactNode}
      </Animated.View>
    </Pressable>
  );
}
