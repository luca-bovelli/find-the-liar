import { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, layout, motion, opacity, type, underTop } from '../theme';
import { Glass } from './Glass';
import { Icon, type IconName } from './Icon';
import { useColumn } from './Page';

export type MenuItem = {
  label: string;
  subtitle?: string;
  icon: IconName;
  onPress: () => void;
  destructive?: boolean;
};

type MenuProps = {
  visible: boolean;
  items: MenuItem[];
  onClose: () => void;
  // The corner control the menu drops from.
  anchor?: 'right' | 'left';
};

// Fallboard's menu: the ellipsis at the top of a page opens a glass menu of
// what can be done there. It pops from its button (scale 0.94 → 1 over
// 180 ms) and closes on any tap outside.
export function Menu({ visible, items, onClose, anchor = 'right' }: MenuProps) {
  const insets = useSafeAreaInsets();
  const column = useColumn();
  const { width } = useWindowDimensions();
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      pop.setValue(0);
      Animated.timing(pop, {
        toValue: 1,
        duration: motion.state,
        easing: motion.ease,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, pop]);

  if (!visible) {
    return null;
  }

  const menuWidth = Math.min(360, width - column.gutterLeft - column.gutterRight);
  const side = anchor === 'right' ? { right: column.gutterRight } : { left: column.gutterLeft };

  return (
    <Modal transparent animationType="none" visible onRequestClose={onClose}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close menu" />
      <Animated.View
        style={[
          styles.wrap,
          side,
          {
            top: insets.top + underTop - layout.edge + layout.gap,
            width: menuWidth,
            opacity: pop,
            transformOrigin: anchor === 'right' ? 'right top' : 'left top',
            transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
          },
        ]}
      >
        <Glass read elevation="pop" style={styles.menu}>
          {items.map((item, index) => (
            <Pressable
              key={index}
              accessibilityRole="menuitem"
              onPress={() => {
                onClose();
                item.onPress();
              }}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            >
              <Icon
                name={item.icon}
                color={item.destructive ? colors.danger : colors.t1}
                opacity={item.destructive ? 1 : opacity.inactive}
              />
              <View style={styles.copy}>
                <Text
                  numberOfLines={1}
                  style={[font(type.l, 600), { color: item.destructive ? colors.danger : colors.t1 }]}
                >
                  {item.label}
                </Text>
                {item.subtitle ? (
                  <Text numberOfLines={1} style={[styles.subtitle, font(type.s)]}>
                    {item.subtitle}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          ))}
        </Glass>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
  },
  menu: {
    padding: 6,
    borderRadius: layout.rMenu,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 54,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  pressed: {
    backgroundColor: colors.fill,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  subtitle: {
    color: colors.t2,
    marginTop: 1,
  },
});
