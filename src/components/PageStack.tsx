import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { reduceMotion } from '../reduceMotion';
import { colors, motion, shadowCSS } from '../theme';

type PageStackProps = {
  // Identifies the page showing; a new key moves to that page.
  pageKey: string;
  // How deep the page sits: a deeper page slides in from the right over the
  // last (a step forward), a shallower one is uncovered as the last slides
  // off (a step back). A page at the same depth rises into place.
  depth: number;
  // The first page rises in as the stack appears (the app opening).
  appear?: boolean;
  children: ReactNode;
};

type How = 'push' | 'pop' | 'rise' | 'fade';
type Outgoing = { key: string; element: ReactNode };

// Fallboard's library.js move: "A step forward slides the new page in from
// the right over the one it came from, which drifts a third of the way left
// and dims under it; a step back slides the page off to the right,
// uncovering the one before as it drifts back. Both on iOS's own curve, over
// half a second." The page leaving keeps its own instance (scrolled where it
// was) while it moves. A page shown in place rises in (.lib-page.is-entering);
// with Reduce Motion every step is a quick cross-fade.
const DRIFT = 0.3;
const DIM = 0.6;
const RISE = 12;

export function PageStack({ pageKey, depth, appear = false, children }: PageStackProps) {
  const { width } = useWindowDimensions();
  const progress = useRef(new Animated.Value(1)).current;
  const [state, setState] = useState<{
    key: string;
    depth: number;
    how: How | null;
    outgoing: Outgoing | null;
    run: number;
  }>({ key: pageKey, depth, how: appear && !reduceMotion() ? 'rise' : null, outgoing: null, run: 0 });
  // What the current page last rendered, to keep showing it while it leaves.
  const lastElement = useRef<ReactNode>(children);

  if (state.key !== pageKey) {
    const step: How = depth > state.depth ? 'push' : depth < state.depth ? 'pop' : 'rise';
    const how = reduceMotion() ? 'fade' : step;
    setState({
      key: pageKey,
      depth,
      how,
      outgoing: how === 'rise' ? null : { key: state.key, element: lastElement.current },
      run: state.run + 1,
    });
  }

  useLayoutEffect(() => {
    if (!state.outgoing) {
      lastElement.current = children;
    }
  });

  useEffect(() => {
    if (!state.how) return;
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration:
        state.how === 'fade' ? motion.cross : state.how === 'rise' ? motion.move : motion.page,
      easing: state.how === 'fade' ? Easing.out(Easing.quad) : motion.ease,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) {
        setState((current) => ({ ...current, how: null, outgoing: null }));
      }
    });
    return () => animation.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.run]);

  const { how, outgoing } = state;
  const at = (from: number, to: number) =>
    progress.interpolate({ inputRange: [0, 1], outputRange: [from, to] });

  type Layer = {
    key: string;
    element: ReactNode;
    x?: Animated.AnimatedInterpolation<number>;
    y?: Animated.AnimatedInterpolation<number>;
    opacity?: Animated.AnimatedInterpolation<number>;
    over?: boolean;
    leaving?: boolean;
  };
  // Every page is a layer keyed by its page, always under this same parent,
  // so the page leaving keeps its instance (and its scroll) as it moves.
  let layers: Layer[] = [{ key: state.key, element: children }];
  if (how === 'rise') {
    layers = [{ key: state.key, element: children, y: at(RISE, 0), opacity: at(0, 1) }];
  } else if (how === 'push' && outgoing) {
    layers = [
      { key: outgoing.key, element: outgoing.element, x: at(0, -DRIFT * width), opacity: at(1, DIM), leaving: true },
      { key: state.key, element: children, x: at(width, 0), over: true },
    ];
  } else if (how === 'pop' && outgoing) {
    layers = [
      { key: state.key, element: children, x: at(-DRIFT * width, 0), opacity: at(DIM, 1) },
      { key: outgoing.key, element: outgoing.element, x: at(0, width), over: true, leaving: true },
    ];
  } else if (how === 'fade' && outgoing) {
    layers = [
      { key: state.key, element: children },
      { key: outgoing.key, element: outgoing.element, opacity: at(1, 0), leaving: true },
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
            layer.over && styles.over,
            layer.opacity ? { opacity: layer.opacity } : null,
            layer.x || layer.y
              ? {
                  transform: [
                    ...(layer.x ? [{ translateX: layer.x }] : []),
                    ...(layer.y ? [{ translateY: layer.y }] : []),
                  ],
                }
              : null,
          ]}
        >
          {layer.element}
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
    backgroundColor: colors.bg,
  },
  // the page on top casts a shadow over the one it covers (.lib-card.is-over)
  over: {
    boxShadow: shadowCSS.over,
  },
});
