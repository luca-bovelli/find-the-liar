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
import { layout, motion, opacity } from '../theme';
import { useColumn } from './Page';
import { Glass } from './Glass';

type BottomSheetProps = {
  visible: boolean;
  children: ReactNode;
  onClose: () => void;
};

// A sheet of reading glass floating an edge above the foot of the screen,
// in the page's gutters and no wider than its column, cornered as Fallboard's
// menus; it rises on Fallboard's curve. The page behind an open control
// dims to --o-dim; a tap on it closes the sheet.
export function BottomSheet({ visible, children, onClose }: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const column = useColumn();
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
          style={[
            styles.scrim,
            {
              paddingBottom: insets.bottom + layout.edge,
              paddingLeft: column.gutterLeft,
              paddingRight: column.gutterRight,
            },
          ]}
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
    backgroundColor: `rgba(0, 0, 0, ${1 - opacity.dim})`,
  },
  sheetWrap: {
    width: '100%',
    maxWidth: layout.contentMax,
  },
  sheet: {
    borderRadius: layout.rMenu,
  },
  inner: {
    padding: layout.edge,
  },
});
