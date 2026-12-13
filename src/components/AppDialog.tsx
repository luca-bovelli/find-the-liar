import { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, layout, motion, type, opacity } from '../theme';
import { Button, type ButtonVariant } from './Button';
import { Glass } from './Glass';

export type DialogAction = {
  label: string;
  onPress?: () => void;
  // 'primary' is the main (white) action, 'reveal' a destructive one, and
  // 'secondary' / 'ghost' the flat ones.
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

function buttonVariant(action: DialogAction, only: boolean): ButtonVariant {
  if (action.variant === 'reveal') return 'danger';
  if (action.variant === 'primary' || only) return 'main';
  return 'flat';
}

// Every alert in the app: a card of reading glass that pops in (Fallboard's
// pop: scale 0.94 → 1), its actions pills side by side.
export function AppDialog({ config, onClose }: AppDialogProps) {
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (config) {
      pop.setValue(0);
      Animated.timing(pop, {
        toValue: 1,
        duration: motion.state,
        easing: motion.ease,
        useNativeDriver: true,
      }).start();
    }
  }, [config, pop]);

  if (!config) {
    return null;
  }

  const runAction = (action: DialogAction) => {
    if (!action.keepOpen) {
      onClose();
    }
    action.onPress?.();
  };
  const only = config.actions.length === 1;
  const sideBySide = config.actions.length === 2;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose}>
        <Animated.View
          style={[
            styles.cardWrap,
            {
              opacity: pop,
              transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
            },
          ]}
        >
          <Glass read elevation="pop" style={styles.card}>
            <Pressable onPress={() => {}}>
              <Text style={[styles.title, font(17, 650)]}>{config.title}</Text>
              {config.message ? (
                <Text style={[styles.message, font(type.m)]}>{config.message}</Text>
              ) : null}
              <View style={[styles.actions, sideBySide && styles.actionsRow]}>
                {config.actions.map((action, index) => (
                  <Button
                    key={index}
                    title={action.label}
                    variant={buttonVariant(action, only)}
                    onPress={() => runAction(action)}
                    style={sideBySide ? styles.half : undefined}
                  />
                ))}
              </View>
            </Pressable>
          </Glass>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: layout.edge,
    // the page behind an open control, at --o-dim
    backgroundColor: `rgba(0, 0, 0, ${1 - opacity.dim})`,
  },
  // a menu's width and corner
  cardWrap: {
    width: '100%',
    maxWidth: layout.sheetW,
  },
  card: {
    padding: layout.edge,
    borderRadius: layout.rMenu,
  },
  title: {
    color: colors.t1,
    textAlign: 'center',
  },
  message: {
    color: colors.t2,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
  },
  actions: {
    marginTop: layout.edge,
    gap: layout.gap,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  half: {
    flex: 1,
  },
});
