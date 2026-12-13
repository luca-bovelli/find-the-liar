import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, font, layout, opacity, type } from '../theme';
import { Glass } from './Glass';
import { Icon } from './Icon';

type StepperProps = {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  canDecrement: boolean;
  canIncrement: boolean;
  decrementLabel: string;
  incrementLabel: string;
};

// − value + on one glass shell, its buttons washed like a segment when
// pressed (the same 40 px parts, 2 px inside the glass, as the segmented
// control).
export function Stepper({
  value,
  onDecrement,
  onIncrement,
  canDecrement,
  canIncrement,
  decrementLabel,
  incrementLabel,
}: StepperProps) {
  return (
    <Glass style={styles.shell}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={decrementLabel}
        disabled={!canDecrement}
        hitSlop={4}
        onPress={onDecrement}
        style={({ pressed }) => [styles.step, pressed && styles.pressed]}
      >
        <Icon name="minus" size={18} opacity={canDecrement ? 1 : opacity.dim} />
      </Pressable>
      <Text style={[styles.value, font(type.l, 600)]}>{value}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={incrementLabel}
        disabled={!canIncrement}
        hitSlop={4}
        onPress={onIncrement}
        style={({ pressed }) => [styles.step, pressed && styles.pressed]}
      >
        <Icon name="plus" size={18} opacity={canIncrement ? 1 : opacity.dim} />
      </Pressable>
    </Glass>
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
  pressed: {
    backgroundColor: colors.fill,
  },
  value: {
    minWidth: 28,
    color: colors.t1,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
