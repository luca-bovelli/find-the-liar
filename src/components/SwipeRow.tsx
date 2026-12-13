import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import {
  Animated,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, font, layout, motion, type } from '../theme';

// A row that slides aside to show what can be done to it without opening
// it, as iOS's lists do: swiped left it shows Delete at its end; swiped all
// the way, or let go past half the row, it deletes; a tap on it, or another
// row swiped, puts it back. The action is a red pill, as a press's wash is
// a pill, 4 px inside the row.

type SwipeRowProps = {
  children: ReactNode;
  actionLabel: string;
  onAction: () => void;
  // The row asks first (a dialog), so it slides back rather than away.
  confirms?: boolean;
  // The row's outer view, to measure it (a menu opened from it).
  rowRef?: Ref<View>;
  // A right click on it (the web, with a mouse): its menu, as a hold opens
  // it on a touch screen.
  onMenu?: () => void;
};

const ACTION_W = 88;
// Only one row stands open at a time.
let closeOpenRow: (() => void) | null = null;

export function SwipeRow({
  children,
  actionLabel,
  onAction,
  confirms = false,
  rowRef,
  onMenu,
}: SwipeRowProps) {
  const x = useRef(new Animated.Value(0)).current;
  const node = useRef<View | null>(null);
  const menu = useRef(onMenu);
  menu.current = onMenu;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const element = node.current as unknown as HTMLElement | null;
    if (!element?.addEventListener) return;
    const open = (event: MouseEvent) => {
      if (!menu.current) return;
      event.preventDefault();
      menu.current();
    };
    element.addEventListener('contextmenu', open);
    return () => element.removeEventListener('contextmenu', open);
  }, []);
  const [width, setWidth] = useState(0);
  const [open, setOpen] = useState(false);
  const start = useRef(0);
  const at = useRef(0);

  useEffect(() => {
    const id = x.addListener(({ value }) => {
      at.current = value;
    });
    return () => x.removeListener(id);
  }, [x]);

  const settle = (to: number, done?: () => void) => {
    Animated.timing(x, {
      toValue: to,
      duration: motion.move,
      easing: motion.ease,
      // the action's width follows it: layout, so not on the native driver
      useNativeDriver: false,
    }).start(({ finished }) => finished && done?.());
  };

  const close = () => {
    setOpen(false);
    settle(0);
    if (closeOpenRow === close) closeOpenRow = null;
  };

  const act = () => {
    if (closeOpenRow === close) closeOpenRow = null;
    setOpen(false);
    if (confirms) {
      settle(0);
      onAction();
    } else {
      settle(-width, onAction);
    }
  };

  // the latest of these, for the responder made once
  const live = useRef({ width, close, act });
  live.current = { width, close, act };

  const responder = useMemo(
    () =>
      PanResponder.create({
        // sideways, clearly more than up or down: the row's; anything else
        // is the page's scroll
        onMoveShouldSetPanResponderCapture: (_, g) =>
          Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderGrant: () => {
          if (closeOpenRow && closeOpenRow !== live.current.close) closeOpenRow();
          x.stopAnimation();
          start.current = at.current;
        },
        onPanResponderMove: (_, g) => {
          let value = start.current + g.dx;
          // past either end it gives, a fifth as far
          if (value > 0) value *= 0.2;
          x.setValue(value);
        },
        onPanResponderRelease: (_, g) => {
          const value = start.current + g.dx;
          const rowWidth = live.current.width;
          if (-value > rowWidth * 0.5 || (g.vx < -1.5 && -value > ACTION_W)) {
            live.current.act();
          } else if (-value > ACTION_W / 2 || g.vx < -0.5) {
            setOpen(true);
            closeOpenRow = live.current.close;
            settle(-ACTION_W);
          } else {
            live.current.close();
          }
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderTerminate: () => live.current.close(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // The action widens as the row goes past it, and fills the row's end.
  const actionWidth = x.interpolate({
    inputRange: [-Math.max(width, ACTION_W + 1), -ACTION_W, 0],
    outputRange: [Math.max(width, ACTION_W + 1), ACTION_W, 0],
    extrapolate: 'clamp',
  });

  return (
    <View
      ref={(instance) => {
        node.current = instance;
        if (typeof rowRef === 'function') rowRef(instance);
        else if (rowRef) (rowRef as { current: View | null }).current = instance;
      }}
      style={styles.wrap}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      {...responder.panHandlers}
    >
      <Animated.View
        style={[styles.action, { width: actionWidth }]}
        aria-hidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          focusable={open}
          onPress={act}
          style={styles.actionPill}
        >
          <Text numberOfLines={1} style={[styles.actionText, font(type.m, 600)]}>
            {actionLabel}
          </Text>
        </Pressable>
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: x }] }}>
        {children}
        {open ? (
          <Pressable
            accessibilityLabel="Close"
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    // the page scrolls up and down; sideways is the row's
    ...(Platform.OS === 'web' ? ({ touchAction: 'pan-y' } as object) : null),
  },
  // as wide as the row has moved aside; the pill inside it keeps a gap from
  // the row and shows only once there's room for it
  action: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    overflow: 'hidden',
  },
  actionPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: layout.gap,
    right: 0,
    borderRadius: layout.rRow,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  actionText: {
    color: colors.white,
  },
});
