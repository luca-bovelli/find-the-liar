import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, layout, motion, opacity } from '../theme';

// Fallboard's press feedback (dist/index.html "press and hover", js/app.js):
// pressing a control shows a highlight pill 4 px inside its glass edge and
// grows the whole shell by the same 2 px on its longer side, whatever its
// size. Flat content (rows, flat buttons) shows a wash over its surface and
// doesn't move. The state is held for at least 140 ms, so a quick tap is
// still seen. A mouse gets the same highlight, fainter, on hover.

type PressState = { shown: Animated.Value };
const PressContext = createContext<PressState | null>(null);

type PressableScaleProps = PressableProps & {
  // Visual styles go on the inner animated view, not the Pressable itself.
  style?: StyleProp<ViewStyle>;
  // Layout of the Pressable within its parent (flex, alignment, margins).
  containerStyle?: StyleProp<ViewStyle>;
  // Whether the shell grows while pressed (glass controls and the floating
  // main action do; flat content doesn't).
  grows?: boolean;
  children?: ReactNode;
};

export function PressableScale({
  style,
  containerStyle,
  grows = true,
  disabled,
  children,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  onLayout,
  ...pressableProps
}: PressableScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const shown = useRef(new Animated.Value(0)).current;
  const [longer, setLonger] = useState<number>(layout.control);
  const pressedAt = useRef(0);
  const hovered = useRef(false);
  const release = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ease = (value: Animated.Value, toValue: number) =>
    Animated.timing(value, {
      toValue,
      duration: motion.press,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();

  const rest = () => {
    ease(shown, hovered.current ? opacity.inactive : 0);
    if (grows) ease(scale, 1);
  };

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
        if (release.current) clearTimeout(release.current);
        if (!disabled) {
          pressedAt.current = Date.now();
          ease(shown, 1);
          if (grows) ease(scale, 1 + layout.pressGrow / longer);
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        const held = Date.now() - pressedAt.current;
        release.current = setTimeout(rest, Math.max(0, layout.pressHold - held));
        onPressOut?.(event);
      }}
      onHoverIn={(event) => {
        hovered.current = true;
        if (!disabled) ease(shown, opacity.inactive);
        onHoverIn?.(event);
      }}
      onHoverOut={(event) => {
        hovered.current = false;
        ease(shown, 0);
        onHoverOut?.(event);
      }}
    >
      <PressContext.Provider value={{ shown }}>
        <Animated.View style={[style, grows && { transform: [{ scale }] }]}>{children}</Animated.View>
      </PressContext.Provider>
    </Pressable>
  );
}

type PressPillProps = {
  // How far inside the control's edge it sits: 4 px inside glass, 0 for a
  // wash over flat content.
  inset?: number | { horizontal: number; vertical: number };
  // --cf: a light wash, or the dark one on the white main action.
  ink?: 'light' | 'dark';
  radius?: number;
};

// The highlight a press shows, drawn under the control's content (and, in a
// piece of glass, over the glass): put it first inside the control.
export function PressPill({ inset = 4, ink = 'light', radius = 999 }: PressPillProps) {
  const press = useContext(PressContext);
  if (!press) return null;
  const h = typeof inset === 'number' ? inset : inset.horizontal;
  const v = typeof inset === 'number' ? inset : inset.vertical;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: v,
        bottom: v,
        left: h,
        right: h,
        borderRadius: radius,
        backgroundColor: ink === 'dark' ? colors.fillInk : colors.fill,
        opacity: press.shown,
      }}
    />
  );
}
