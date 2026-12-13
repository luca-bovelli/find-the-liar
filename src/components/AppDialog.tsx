import { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, spacing } from '../theme';
import { Material } from './Material';

export type DialogAction = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'reveal' | 'secondary' | 'ghost';
  // When true the dialog stays open after the action (e.g. copy feedback).
  keepOpen?: boolean;
};

export type DialogConfig = {
  title: string;
  message?: string;
  actions: DialogAction[];
};

type AppDialogProps = {
  config: DialogConfig | null;
  onClose: () => void;
};

// The card pops in with a little spring on top of the modal fade.
export function DialogCardEntrance({ children }: { children: React.ReactNode }) {
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.spring(pop, {
      toValue: 1,
      friction: 7,
      tension: 120,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Animated.View
      style={{
        width: '100%',
        alignItems: 'center',
        opacity: pop,
        transform: [
          {
            scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

function actionTextStyle(action: DialogAction) {
  if (action.variant === 'reveal') {
    return [styles.actionLabel, styles.destructiveLabel, font(17, 500)];
  }
  if (action.variant === 'ghost' || action.variant === 'secondary') {
    return [styles.actionLabel, font(17, 400)];
  }
  return [styles.actionLabel, font(17, 600)];
}

// iOS-style alert replacing every Alert.alert: narrow centered card,
// hairline-separated text buttons. Any action press dismisses the dialog.
export function AppDialog({ config, onClose }: AppDialogProps) {
  if (!config) {
    return null;
  }

  const runAction = (action: DialogAction) => {
    if (!action.keepOpen) {
      onClose();
    }
    action.onPress?.();
  };

  // Two actions sit side by side like a native alert; any other count
  // stacks them vertically.
  const horizontal = config.actions.length === 2;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose}>
        <DialogCardEntrance>
          <Material style={styles.card} tintOpacity={0.72}>
            <Pressable onPress={() => {}}>
            <View style={styles.copy}>
              <Text style={[styles.title, font(17, 600)]}>{config.title}</Text>
              {config.message ? (
                <Text style={[styles.message, font(13, 400)]}>{config.message}</Text>
              ) : null}
            </View>
            <View style={styles.separator} />
            <View style={horizontal ? styles.actionsRow : undefined}>
              {config.actions.map((action, index) => (
                <View key={index} style={horizontal ? styles.actionCellWrap : undefined}>
                  {horizontal && index > 0 ? (
                    <View style={styles.verticalSeparator} />
                  ) : null}
                  {!horizontal && index > 0 ? <View style={styles.separator} /> : null}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => runAction(action)}
                    style={({ pressed }) => [
                      styles.action,
                      pressed && styles.actionPressed,
                    ]}
                  >
                    <Text style={actionTextStyle(action)}>{action.label}</Text>
                  </Pressable>
                </View>
              ))}
            </View>
            </Pressable>
          </Material>
        </DialogCardEntrance>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: 286,
    borderRadius: 14,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  copy: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  title: {
    color: colors.ink,
    textAlign: 'center',
  },
  message: {
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 5,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  actionCellWrap: {
    flex: 1,
    flexDirection: 'column',
    position: 'relative',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
  },
  verticalSeparator: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
    zIndex: 1,
  },
  action: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  actionPressed: {
    backgroundColor: colors.line,
  },
  actionLabel: {
    color: colors.accent,
    textAlign: 'center',
  },
  destructiveLabel: {
    color: colors.danger,
  },
});
