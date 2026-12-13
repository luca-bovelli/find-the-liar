import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { colors, font, layout, motion, type } from '../theme';
import { Glass } from './Glass';

type SegmentedControlProps<T extends string> = {
  options: T[];
  labels: Record<T, string>;
  selected: T;
  onSelect: (option: T) => void;
  // Share the available width equally instead of fitting each label.
  stretch?: boolean;
};

type Box = { x: number; width: number };

// Fallboard's segmented control (.seg): one glass shell, the chosen segment
// marked by a pill that slides. The pill sits 4 px inside the glass edge, so
// every 40 px segment keeps its full touch area.
export function SegmentedControl<T extends string>({
  options,
  labels,
  selected,
  onSelect,
  stretch = false,
}: SegmentedControlProps<T>) {
  const [boxes, setBoxes] = useState<Partial<Record<T, Box>>>({});
  const pillX = useRef(new Animated.Value(0)).current;
  const pillWidth = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);

  const target = boxes[selected];
  useEffect(() => {
    if (!target) return;
    const x = target.x + 2;
    const width = target.width - 4;
    if (!placed.current) {
      // A bar just built: the pill starts in place.
      pillX.setValue(x);
      pillWidth.setValue(width);
      placed.current = true;
      return;
    }
    Animated.parallel([
      Animated.timing(pillX, { toValue: x, duration: motion.move, easing: motion.ease, useNativeDriver: false }),
      Animated.timing(pillWidth, { toValue: width, duration: motion.move, easing: motion.ease, useNativeDriver: false }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.x, target?.width]);

  return (
    <Glass style={[styles.shell, stretch && styles.stretch]}>
      {target ? (
        <Animated.View pointerEvents="none" style={[styles.pill, { left: pillX, width: pillWidth }]} />
      ) : null}
      {options.map((option) => {
        const active = option === selected;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(option)}
            onLayout={(event) => {
              const { x, width } = event.nativeEvent.layout;
              setBoxes((current) => ({ ...current, [option]: { x, width } }));
            }}
            style={[styles.segment, stretch && styles.segmentStretch]}
          >
            <Text
              numberOfLines={1}
              style={[font(type.m, 600), { color: active ? colors.t1 : colors.t2 }]}
            >
              {labels[option]}
            </Text>
          </Pressable>
        );
      })}
    </Glass>
  );
}

const styles = StyleSheet.create({
  shell: {
    flexDirection: 'row',
    height: layout.control,
    padding: 2,
    borderRadius: layout.control / 2,
  },
  stretch: {
    alignSelf: 'stretch',
  },
  pill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    borderRadius: 18,
    backgroundColor: colors.fill,
  },
  segment: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentStretch: {
    flex: 1,
    paddingHorizontal: 12,
  },
});
