import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, font, radii } from '../theme';

type StepperProps = {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  canDecrement: boolean;
  canIncrement: boolean;
  decrementLabel: string;
  incrementLabel: string;
};

// The iOS joined − | + stepper, with the current value shown alongside.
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
    <View style={styles.wrap}>
      <Text style={[styles.value, font(17, 600)]}>{value}</Text>
      <View style={styles.control}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={decrementLabel}
          disabled={!canDecrement}
          onPress={onDecrement}
          style={({ pressed }) => [
            styles.segment,
            pressed && styles.segmentPressed,
            !canDecrement && styles.segmentDisabled,
          ]}
        >
          <Ionicons name="remove" size={19} color={colors.ink} />
        </Pressable>
        <View style={styles.divider} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={incrementLabel}
          disabled={!canIncrement}
          onPress={onIncrement}
          style={({ pressed }) => [
            styles.segment,
            pressed && styles.segmentPressed,
            !canIncrement && styles.segmentDisabled,
          ]}
        >
          <Ionicons name="add" size={19} color={colors.ink} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  value: {
    color: colors.ink,
    minWidth: 24,
    textAlign: 'right',
  },
  control: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.segmentTrack,
    borderRadius: radii.control,
    overflow: 'hidden',
  },
  segment: {
    width: 44,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  segmentDisabled: {
    opacity: 0.35,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
});
