import { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, layout, motion, opacity, type } from '../theme';
import { Glass } from './Glass';
import { Icon, type IconName } from './Icon';
import { useColumn } from './Page';
import { PressableScale, PressPill } from './PressableScale';

export type MenuItem = {
  label: string;
  subtitle?: string;
  icon: IconName;
  onPress: () => void;
  destructive?: boolean;
};

// Where a menu opened from something on the page (a held row) drops from,
// in window coordinates.
export type MenuAnchor = { x: number; y: number; width: number; height: number };

type MenuProps = {
  visible: boolean;
  items: MenuItem[];
  onClose: () => void;
  // A row the menu opens from; without one it drops from the ellipsis at
  // the page's top right.
  at?: MenuAnchor | null;
};

// Fallboard's menu (dist/index.html .menu, .lib-menu): a sheet of reading
// glass under the ellipsis, against the right edge, 360 px wide (the width
// of the screen less its gutters below 408 px). It pops from its button
// (scale 0.94 → 1 over 180 ms), scrolls inside when it would pass the
// screen's bottom, and closes on any tap outside.
export function Menu({ visible, items, onClose, at }: MenuProps) {
  const insets = useSafeAreaInsets();
  const column = useColumn();
  const { width, height } = useWindowDimensions();
  const pop = useRef(new Animated.Value(0)).current;
  // Only a tap that starts outside the menu closes it: the finger lifting
  // from the row that was held to open it lands there too.
  const armed = useRef(false);

  useEffect(() => {
    if (visible) {
      armed.current = false;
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

  const menuWidth =
    width < layout.sheetW + 3 * layout.edge
      ? width - column.gutterLeft - column.gutterRight
      : layout.sheetW;
  const topBar = insets.top + layout.edge + layout.control + layout.gap;
  // From a row: under it if it fits, over it if not, against its right end.
  const estimate = items.length * 54 + 12;
  const below = at ? at.y + at.height + layout.gap : topBar;
  const fitsBelow = !at || below + estimate <= height - insets.bottom - layout.edge;
  const right = at
    ? Math.max(column.gutterRight, width - (at.x + at.width))
    : column.gutterRight;
  const place = fitsBelow
    ? { top: below, maxHeight: height - below - insets.bottom - layout.edge }
    : { bottom: height - (at?.y ?? 0) + layout.gap, maxHeight: (at?.y ?? 0) - insets.top - layout.edge };
  const origin = `${menuWidth - 22}px ${fitsBelow ? '0px' : '100%'}`;

  return (
    <Modal transparent animationType="none" visible onRequestClose={onClose}>
      {/* opened from a row, over the page's own content: the page behind
          it dims as it does behind any open control (--o-dim) */}
      {at ? (
        <Animated.View pointerEvents="none" style={[styles.scrim, { opacity: pop }]} />
      ) : null}
      <Pressable
        style={StyleSheet.absoluteFill}
        accessibilityLabel="Close menu"
        onPressIn={() => {
          armed.current = true;
        }}
        onPress={() => {
          if (armed.current) onClose();
          armed.current = false;
        }}
      />
      <Animated.View
        style={[
          styles.wrap,
          place,
          {
            right,
            width: menuWidth,
            opacity: pop,
            transformOrigin: origin,
            transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
          },
        ]}
      >
        <Glass read elevation="pop" style={styles.menu}>
          <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
            {items.map((item, index) => (
              <PressableScale
                key={index}
                accessibilityRole="menuitem"
                grows={false}
                onPress={() => {
                  onClose();
                  item.onPress();
                }}
                style={styles.item}
              >
                <PressPill inset={0} radius={16} />
                <View style={styles.iconCell}>
                  <Icon
                    name={item.icon}
                    color={item.destructive ? colors.danger : colors.t1}
                    opacity={item.destructive ? 1 : opacity.inactive}
                  />
                </View>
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
              </PressableScale>
            ))}
          </ScrollView>
        </Glass>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: `rgba(0, 0, 0, ${1 - opacity.dim})`,
  },
  menu: {
    padding: 6,
    borderRadius: layout.rMenu,
    flexShrink: 1,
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
  iconCell: {
    width: 22,
    alignItems: 'center',
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  subtitle: {
    color: colors.t2,
  },
});
