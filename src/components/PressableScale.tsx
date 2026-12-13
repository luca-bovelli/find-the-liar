import { useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { layout, motion } from '../theme';

type PressableScaleProps = PressableProps & {
  // Visual styles go on the inner animated view, not the Pressable itself.
  style?: StyleProp<ViewStyle>;
  // Layout of the Pressable within its parent (flex, alignment, margins).
  containerStyle?: StyleProp<ViewStyle>;
  // Pixels the control grows on its longer side while pressed.
  grow?: number;
};

// Fallboard's press feedback: a pressed control grows by the same 2 px on
// its longer side, whatever its size, over 120 ms.
export function PressableScale({
  style,
  containerStyle,
  grow = layout.pressGrow,
  disabled,
  children,
  onPressIn,
  onPressOut,
  onLayout,
  ...pressableProps
}: PressableScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const [longer, setLonger] = useState(layout.round);

  const scaleTo = (toValue: number) =>
    Animated.timing(scale, {
      toValue,
      duration: motion.press,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();

  return (
    <Pressable
      {...pressableProps}
      style={containerStyle}
      disabled={disabled}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setLonger(Math.max(width, height, 1));
        onLayout?.(event);
      }}
      onPressIn={(event) => {
        if (!disabled) {
          scaleTo(1 + grow / longer);
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scaleTo(1);
        onPressOut?.(event);
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children as React.ReactNode}
      </Animated.View>
    </Pressable>
  );
}
