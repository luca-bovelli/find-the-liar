import { useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';
import { colors, font, layout, motion, opacity, type } from '../theme';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { PressableScale, PressPill } from './PressableScale';

type StepperProps = {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  canDecrement: boolean;
  canIncrement: boolean;
  decrementLabel: string;
  incrementLabel: string;
};

// − value + in one glass pill, as Fallboard's speed control (.tempo): 40 px
// parts 2 px inside the glass, a pressed one washed, and the whole pill
// growing 2 px while one is pressed; the value a readout (14 px, 600).
export function Stepper({
  value,
  onDecrement,
  onIncrement,
  canDecrement,
  canIncrement,
  decrementLabel,
  incrementLabel,
}: StepperProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const [width, setWidth] = useState(120);
  const grow = (on: boolean) =>
    Animated.timing(scale, {
      toValue: on ? 1 + layout.pressGrow / width : 1,
      duration: motion.press,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  const step = (icon: 'minus' | 'plus', label: string, enabled: boolean, onPress: () => void) => (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={!enabled}
      grows={false}
      hitSlop={4}
      onPress={onPress}
      onPressIn={() => grow(true)}
      onPressOut={() => setTimeout(() => grow(false), layout.pressHold)}
      style={styles.step}
    >
      <PressPill inset={0} />
      <Icon name={icon} size={18} opacity={enabled ? 1 : opacity.dim} />
    </PressableScale>
  );
  return (
    <Animated.View
      style={{ transform: [{ scale }] }}
      onLayout={(event) => setWidth(Math.max(event.nativeEvent.layout.width, 1))}
    >
      <Glass style={styles.shell}>
        {step('minus', decrementLabel, canDecrement, onDecrement)}
        <Text style={[styles.value, font(type.m, 600)]}>{value}</Text>
        {step('plus', incrementLabel, canIncrement, onIncrement)}
      </Glass>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flexDirection: 'row',
    alignItems: 'center',
    height: layout.control,
    padding: 2,
    borderRadius: layout.control / 2,
  },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    minWidth: 28,
    color: colors.t1,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
