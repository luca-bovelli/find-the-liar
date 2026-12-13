import { useEffect, useRef, type ReactNode } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { layout, motion } from '../theme';
import { Glass } from './Glass';

type BottomSheetProps = {
  visible: boolean;
  children: ReactNode;
  onClose: () => void;
};

// A sheet of reading glass floating an edge above the foot of the screen
// (as Fallboard's sheets float, never touching the screen's edges), rising
// on Fallboard's curve. A tap on the dimmed page closes it.
export function BottomSheet({ visible, children, onClose }: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      rise.setValue(0);
      Animated.timing(rise, {
        toValue: 1,
        duration: motion.move,
        easing: motion.ease,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, rise]);

  if (!visible) {
    return null;
  }

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={[styles.scrim, { paddingBottom: insets.bottom + layout.gap }]}
          onPress={onClose}
        >
          <Animated.View
            style={[
              styles.sheetWrap,
              {
                opacity: rise,
                transform: [
                  { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [48, 0] }) },
                ],
              },
            ]}
          >
            <Glass read elevation="pop" style={styles.sheet}>
              <Pressable onPress={() => {}} style={styles.inner}>
                {children}
              </Pressable>
            </Glass>
          </Animated.View>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  scrim: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: layout.gap,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sheetWrap: {
    width: '100%',
    maxWidth: 560,
  },
  sheet: {
    borderRadius: 28,
  },
  inner: {
    padding: 20,
  },
});
