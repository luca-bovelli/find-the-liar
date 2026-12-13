import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, radii } from '../theme';

type SegmentedControlProps<T extends string> = {
  options: T[];
  labels: Record<T, string>;
  selected: T;
  onSelect: (option: T) => void;
  // Stretch segments to share the available width equally.
  stretch?: boolean;
};

// The iOS segmented control: gray track, elevated active segment.
export function SegmentedControl<T extends string>({
  options,
  labels,
  selected,
  onSelect,
  stretch = false,
}: SegmentedControlProps<T>) {
  return (
    <View style={[styles.track, stretch && styles.stretch]}>
      {options.map((option) => {
        const active = option === selected;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(option)}
            style={({ pressed }) => [
              styles.segment,
              stretch && styles.segmentStretch,
              active && styles.segmentActive,
              pressed && !active && styles.segmentPressed,
            ]}
          >
            <Text
              style={[
                styles.label,
                active && styles.labelActive,
                font(13, active ? 600 : 500),
              ]}
            >
              {labels[option]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.segmentTrack,
    borderRadius: radii.control,
    padding: 2,
  },
  stretch: {
    alignSelf: 'stretch',
  },
  segment: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: radii.control - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentStretch: {
    flex: 1,
  },
  segmentActive: {
    backgroundColor: colors.segmentActive,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentPressed: {
    opacity: 0.7,
  },
  label: {
    color: colors.inkMuted,
  },
  labelActive: {
    color: colors.white,
  },
});
