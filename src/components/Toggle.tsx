import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { colors, motion } from '../theme';

type ToggleProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
};

const TRACK_W = 52;
const TRACK_H = 32;
const KNOB = 26;
const INSET = (TRACK_H - KNOB) / 2;

// An on/off switch in Fallboard's monochrome: off is the light wash with a
// white knob, on is white (as its main buttons are) with a black knob.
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
      accessibilityState={{ checked: value }}
      hitSlop={8}
      onPress={() => onValueChange(!value)}
    >
      <Animated.View
        style={[
          styles.track,
          {
            backgroundColor: on.interpolate({
              inputRange: [0, 1],
              outputRange: [colors.fill, colors.t1],
            }),
          },
        ]}
      >
        <Animated.View
          style={[
            styles.knob,
            {
              backgroundColor: on.interpolate({
                inputRange: [0, 1],
                outputRange: [colors.t1, colors.bg],
              }),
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
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.45,
    shadowRadius: 2.5,
    elevation: 2,
  },
});
