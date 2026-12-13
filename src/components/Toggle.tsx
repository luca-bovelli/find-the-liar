import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { colors, motion, shadows } from '../theme';

type ToggleProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
};

const TRACK_W = 52;
const TRACK_H = 32;
const KNOB = 26;
const INSET = (TRACK_H - KNOB) / 2;

// An on/off switch from Fallboard's slider (.speed): only the page's own
// colours, the track --fill, filled --t2 when on; the thumb a plain white
// capsule with the knob's shadow, never glass (no glass on glass).
export function Toggle({ value, onValueChange, accessibilityLabel }: ToggleProps) {
  const on = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(on, {
      toValue: value ? 1 : 0,
      duration: motion.move,
      easing: motion.ease,
      useNativeDriver: false,
    }).start();
  }, [value, on]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      aria-checked={value}
      hitSlop={8}
      onPress={() => onValueChange(!value)}
    >
      <Animated.View
        style={[
          styles.track,
          {
            backgroundColor: on.interpolate({
              inputRange: [0, 1],
              outputRange: [colors.fill, colors.t2],
            }),
          },
        ]}
      >
        <Animated.View
          style={[
            styles.knob,
            {
              transform: [
                {
                  translateX: on.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, TRACK_W - KNOB - INSET * 2],
                  }),
                },
              ],
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    padding: INSET,
  },
  knob: {
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: colors.t1,
    ...shadows.knob,
  },
});
