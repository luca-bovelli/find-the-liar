import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';
import { colors, motion } from '../theme';

type PageStackProps = {
  // Identifies the page showing; a new key moves to that page.
  pageKey: string;
  // How deep the page sits: a deeper page slides in from the right over the
  // last (a step forward), a shallower one is uncovered as the last slides
  // off (a step back). Equal depths swap without moving.
  depth: number;
  children: ReactNode;
};

type Outgoing = { key: string; element: ReactNode; direction: 'push' | 'pop' };

// Pages move as an iOS app's screens do (and Fallboard's): a step forward
// slides the new page in from the right over the old one, which drifts a
// third of the way left and dims under it; a step back slides it off again.
// The page leaving keeps its own instance (scrolled where it was) while it
// moves.
export function PageStack({ pageKey, depth, children }: PageStackProps) {
  const { width } = useWindowDimensions();
  const progress = useRef(new Animated.Value(1)).current;
  const [state, setState] = useState<{ key: string; depth: number; outgoing: Outgoing | null }>({
    key: pageKey,
    depth,
    outgoing: null,
  });
  // What the current page last rendered, to keep showing it while it leaves.
  const lastElement = useRef<ReactNode>(children);

  if (state.key !== pageKey) {
    const direction = depth > state.depth ? 'push' : depth < state.depth ? 'pop' : null;
    setState({
      key: pageKey,
      depth,
      outgoing: direction ? { key: state.key, element: lastElement.current, direction } : null,
    });
  }

  useLayoutEffect(() => {
    if (!state.outgoing) {
      lastElement.current = children;
    }
  });

  useEffect(() => {
    if (!state.outgoing) return;
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.page,
      easing: motion.ease,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) {
        setState((current) => ({ ...current, outgoing: null }));
      }
    });
    return () => animation.stop();
  }, [state.outgoing, progress]);

  const outgoing = state.outgoing;
  const slide = (from: number, to: number) =>
    progress.interpolate({ inputRange: [0, 1], outputRange: [from, to] });

  type Layer = {
    key: string;
    element: ReactNode;
    x?: Animated.AnimatedInterpolation<number>;
    dim?: Animated.AnimatedInterpolation<number>;
    top?: boolean;
    leaving?: boolean;
  };
  // Every page is a layer keyed by its page, always under this same parent,
  // so the page leaving keeps its instance (and its scroll) as it moves.
  let layers: Layer[] = [{ key: state.key, element: children }];
  if (outgoing?.direction === 'push') {
    layers = [
      { key: outgoing.key, element: outgoing.element, x: slide(0, -width / 3), dim: slide(0, 1), leaving: true },
      { key: state.key, element: children, x: slide(width, 0), top: true },
    ];
  } else if (outgoing?.direction === 'pop') {
    layers = [
      { key: state.key, element: children, x: slide(-width / 3, 0), dim: slide(1, 0) },
      { key: outgoing.key, element: outgoing.element, x: slide(0, width), top: true, leaving: true },
    ];
  }

  return (
    <View style={styles.stack}>
      {layers.map((layer) => (
        <Animated.View
          key={layer.key}
          pointerEvents={layer.leaving ? 'none' : 'auto'}
          style={[
            styles.layer,
            layer.top && styles.top,
            layer.x ? { transform: [{ translateX: layer.x }] } : null,
          ]}
        >
          <View style={styles.page}>{layer.element}</View>
          {layer.dim ? (
            <Animated.View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, styles.dim, { opacity: layer.dim }]}
            />
          ) : null}
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    flex: 1,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  page: {
    flex: 1,
  },
  top: {
    shadowColor: '#000000',
    shadowOffset: { width: -10, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
  },
  dim: {
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
});
