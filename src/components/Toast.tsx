import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, layout, motion, type, underTop } from '../theme';
import { Glass } from './Glass';
import { Icon } from './Icon';

type ToastProps = {
  // A new message (or the same one again, with a new `id`) shows the toast.
  message: string | null;
  id?: number;
};

const SHOW_MS = 1800;

// Fallboard's toast: a short note on reading glass, centred just under the
// top controls, that fades away by itself.
export function Toast({ message, id = 0 }: ToastProps) {
  const insets = useSafeAreaInsets();
  const fade = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    setShown(message);
    fade.setValue(0);
    const animation = Animated.sequence([
      Animated.timing(fade, { toValue: 1, duration: motion.state, easing: motion.ease, useNativeDriver: true }),
      Animated.delay(SHOW_MS),
      Animated.timing(fade, { toValue: 0, duration: motion.fade, useNativeDriver: true }),
    ]);
    animation.start(({ finished }) => {
      if (finished) setShown(null);
    });
    return () => animation.stop();
  }, [message, id, fade]);

  if (!shown) {
    return null;
  }
  return (
    <View pointerEvents="none" style={[styles.wrap, { top: insets.top + underTop }]}>
      <Animated.View
        style={{
          opacity: fade,
          transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] }) }],
        }}
      >
        <Glass read style={styles.toast}>
          <Icon name="check" size={16} />
          <Text style={[styles.text, font(type.s, 500)]}>{shown}</Text>
        </Glass>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: layout.edge,
    right: layout.edge,
    alignItems: 'center',
    zIndex: 50,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.gap,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 22,
  },
  text: {
    color: colors.t1,
  },
});
