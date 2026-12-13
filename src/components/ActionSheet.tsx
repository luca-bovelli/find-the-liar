import { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, spacing } from '../theme';
import { Material } from './Material';

export type SheetAction = {
  label: string;
  onPress?: () => void;
  destructive?: boolean;
};

type ActionSheetProps = {
  visible: boolean;
  title?: string;
  actions: SheetAction[];
  cancelLabel: string;
  onClose: () => void;
};

// iOS action sheet: floating rounded group of actions above a separate
// bold Cancel button, sliding up from the bottom.
export function ActionSheet({
  visible,
  title,
  actions,
  cancelLabel,
  onClose,
}: ActionSheetProps) {
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      slide.setValue(0);
      Animated.spring(slide, {
        toValue: 1,
        friction: 9,
        tension: 70,
        useNativeDriver: true,
      }).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) {
    return null;
  }

  const run = (action: SheetAction) => {
    onClose();
    action.onPress?.();
  };

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose}>
        <Animated.View
          style={[
            styles.sheet,
            {
              transform: [
                {
                  translateY: slide.interpolate({
                    inputRange: [0, 1],
                    outputRange: [120, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Material style={styles.group}>
            {title ? (
              <View style={styles.titleWrap}>
                <Text style={[styles.title, font(13, 500)]}>{title}</Text>
              </View>
            ) : null}
            {actions.map((action, index) => (
              <View key={index}>
                {index > 0 || title ? <View style={styles.separator} /> : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => run(action)}
                  style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
                >
                  <Text
                    style={[
                      styles.actionLabel,
                      action.destructive && styles.destructiveLabel,
                      font(19, 500),
                    ]}
                  >
                    {action.label}
                  </Text>
                </Pressable>
              </View>
            ))}
          </Material>
          <Material style={styles.group}>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.cancel, pressed && styles.actionPressed]}
            >
              <Text style={[styles.actionLabel, font(19, 600)]}>{cancelLabel}</Text>
            </Pressable>
          </Material>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    padding: spacing.sm,
  },
  sheet: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  group: {
    borderRadius: 14,
  },
  titleWrap: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
  },
  title: {
    color: colors.inkMuted,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
  },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  actionPressed: {
    backgroundColor: colors.line,
  },
  actionLabel: {
    color: colors.accent,
  },
  destructiveLabel: {
    color: colors.danger,
  },
  cancel: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
});
