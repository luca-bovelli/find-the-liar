import { createContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, layout, motion, type } from '../theme';

type PageProps = {
  children: ReactNode;
  // A large title heads the page and, once it has scrolled up under the top
  // controls, shows small in the bar's middle, as iOS (and Fallboard) do.
  title?: string;
  // Content in place of the large title (the home screen's logo, a pack's
  // name field). The bar title then only shows when `barTitle` is given.
  header?: ReactNode;
  barTitle?: string;
  // A line under the large title (Fallboard's .lib-head p).
  subtitle?: string;
  // The page opens on a hero (components/Hero): its glow shows through the
  // top fade at half strength until the small title shows.
  hero?: boolean;
  // Round glass controls in the top corners.
  left?: ReactNode;
  right?: ReactNode;
  // Controls floating at the foot of the page (its one main action).
  bottom?: ReactNode;
  keyboardAvoiding?: boolean;
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
};

// Fallboard's fades (dist/index.html .lib-fade): black layers over the
// content and under the glass, reaching black exactly at the glass's outer
// edge. They follow the smooth step 1 / (1 + e^(1/t − 1/(1−t))), whose every
// derivative is continuous, so the fade has no start, end or crease the eye
// can find, drawn through 33 stops. A fade of span s runs over 1.49 s,
// centred half way into the span: 99 % black where it reaches black, fully
// black a little beyond, under the glass, and clear a little past its end.
function smoothStep(t: number): number {
  return t <= 0 ? 0 : t >= 1 ? 1 : 1 / (1 + Math.exp(1 / t - 1 / (1 - t)));
}
const FADE_STOPS = 32;
const FADE_BEFORE = 0.245; // of the span, before the point it reaches black
const FADE_LENGTH = 1.49; // of the span, the whole step
type Stops = {
  colors: readonly [string, string, ...string[]];
  locations: readonly [number, number, ...number[]];
};
function fadeStops(fromBlack: boolean): Stops {
  const alphas = Array.from({ length: FADE_STOPS + 1 }, (_, index) =>
    (1 - smoothStep(index / FADE_STOPS)).toFixed(4),
  );
  const colors = (fromBlack ? alphas : [...alphas].reverse()).map((alpha) => `rgba(0, 0, 0, ${alpha})`);
  return {
    colors: colors as unknown as Stops['colors'],
    locations: alphas.map((_, index) => index / FADE_STOPS) as unknown as Stops['locations'],
  };
}
// The top fade runs down from black; the bottom one up from it.
const FADE_DOWN = fadeStops(true);
const FADE_UP = fadeStops(false);
// The bottom fade runs this far above the foot's controls, so what passes
// behind them is dim enough for a glass button's label to read; content
// ends this far above them, clear of it (Fallboard's 64 and 56 px).
const FOOT_FADE_REACH = 64;
const FOOT_CLEARANCE = 56;

// Where the page's content starts, for what reaches past it (a hero's glow
// runs up to the top of the screen).
export const PageContext = createContext<{ top: number }>({ top: 0 });

// The column's horizontal frame: edge to edge with 16 px margins until
// 872 px, then 720 px, centred, so the corner buttons never sit over it.
export function useColumn() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const left = Math.max(layout.edge, insets.left);
  const right = Math.max(layout.edge, insets.right);
  if (width >= layout.columnBreak) {
    const side = (width - layout.contentMax) / 2;
    return { paddingLeft: side, paddingRight: side, gutterLeft: left, gutterRight: right };
  }
  return { paddingLeft: left, paddingRight: right, gutterLeft: left, gutterRight: right };
}

// Fallboard's page (the library): the content is flat on black and scrolls
// under the controls, which float over it on glass; the content fades to
// black under them.
export function Page({
  children,
  title,
  header,
  barTitle,
  subtitle,
  hero = false,
  left,
  right,
  bottom,
  keyboardAvoiding = false,
  keyboardShouldPersistTaps,
}: PageProps) {
  const insets = useSafeAreaInsets();
  const column = useColumn();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [titleHeight, setTitleHeight] = useState(40);
  const [bottomHeight, setBottomHeight] = useState(bottom ? layout.play : 0);
  const [titled, setTitled] = useState(false);
  const titleOn = useRef(new Animated.Value(0)).current;
  // How black the top fade's black end is: over a hero's glow only half,
  // until the small title shows (library.js fadeTarget, eased over 280 ms).
  const floored = hero && !titled;
  const fadeStrength = useRef(new Animated.Value(floored ? 0.5 : 1)).current;
  useEffect(() => {
    Animated.timing(fadeStrength, {
      toValue: floored ? 0.5 : 1,
      duration: motion.move,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [floored, fadeStrength]);

  const smallTitle = title ?? barTitle;
  const hasBar = Boolean(left || right || smallTitle);
  // The top fade reaches black at the controls' top edge (the safe area's
  // edge on a page without them). At rest it spans their depth, a control
  // and an edge, so it never reaches the page's heading; content starts
  // there. Over the first span of scrolling it grows to twice that, so what
  // passes under the small title is dim enough for it to read.
  const topBlack = insets.top + (hasBar ? layout.edge : 0);
  const topSpan = hasBar ? layout.control + layout.edge : layout.edge;
  const top = topBlack + topSpan;
  const fadeGrow = scrollY.interpolate({
    inputRange: [0, topSpan],
    outputRange: [1, 2],
    extrapolate: 'clamp',
  });
  // The bottom fade reaches black at the foot controls' bottom edge and runs
  // FOOT_FADE_REACH above them.
  const bottomBlack = insets.bottom + layout.edge;
  const bottomSpan = bottomHeight + FOOT_FADE_REACH;

  // The small title shows once the heading has scrolled up under the
  // controls (library.js titleCheck): it fades in, rising 6 px.
  const onScroll = (y: number) => {
    const on = y > titleHeight + (hasBar ? layout.edge : 0);
    if (on !== titled) setTitled(on);
  };
  useEffect(() => {
    Animated.timing(titleOn, {
      toValue: titled ? 1 : 0,
      duration: motion.move,
      easing: motion.ease,
      useNativeDriver: true,
    }).start();
  }, [titled, titleOn]);

  const body = (
    <PageContext.Provider value={{ top }}>
    <View style={styles.page}>
      <Animated.ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: true,
          listener: smallTitle || hero
            ? (event: NativeSyntheticEvent<NativeScrollEvent>) =>
                onScroll(event.nativeEvent.contentOffset.y)
            : undefined,
        })}
        contentContainerStyle={{
          paddingTop: top,
          paddingBottom: bottom
            ? bottomBlack + bottomHeight + FOOT_CLEARANCE
            : layout.edge * 2 + insets.bottom,
          paddingLeft: column.paddingLeft,
          paddingRight: column.paddingRight,
          gap: 32,
        }}
      >
        {header || title ? (
          <View onLayout={(event) => setTitleHeight(event.nativeEvent.layout.height)}>
            {header ?? (
              <View style={styles.head}>
                <Text style={[styles.title, font(type.title, 700)]}>{title}</Text>
                {subtitle ? <Text style={[styles.subtitle, font(type.m)]}>{subtitle}</Text> : null}
              </View>
            )}
          </View>
        ) : null}
        {children}
      </Animated.ScrollView>

      {/* The fades: black from the screen's edge to where they reach black,
          then Fallboard's smooth step. Over the content, under the glass. */}
      {topBlack > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.black, { top: 0, height: topBlack, opacity: fadeStrength }]}
        />
      ) : null}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.fade,
          {
            opacity: fadeStrength,
            top: topBlack - FADE_BEFORE * topSpan,
            height: FADE_LENGTH * topSpan,
            // it grows about the point where it reaches black
            transformOrigin: `50% ${FADE_BEFORE * topSpan}px`,
            transform: [{ scaleY: fadeGrow }],
          },
        ]}
      >
        <LinearGradient
          colors={FADE_DOWN.colors}
          locations={FADE_DOWN.locations}
          style={styles.fill}
        />
      </Animated.View>
      {bottom ? (
        <>
          <View pointerEvents="none" style={[styles.black, { bottom: 0, height: bottomBlack }]} />
          <View
            pointerEvents="none"
            style={[
              styles.fade,
              {
                bottom: bottomBlack - FADE_BEFORE * bottomSpan,
                height: FADE_LENGTH * bottomSpan,
              },
            ]}
          >
            <LinearGradient
              colors={FADE_UP.colors}
              locations={FADE_UP.locations}
              style={styles.fill}
            />
          </View>
        </>
      ) : null}

      {hasBar ? (
        <View
          pointerEvents="box-none"
          style={[
            styles.bar,
            { top: topBlack, left: column.gutterLeft, right: column.gutterRight },
          ]}
        >
          <View style={styles.barSide}>{left}</View>
          <View style={[styles.barSide, styles.barSideRight]}>{right}</View>
          {smallTitle ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.barTitle,
                {
                  opacity: titleOn,
                  transform: [
                    {
                      translateY: titleOn.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }),
                    },
                  ],
                },
              ]}
            >
              <Text numberOfLines={1} style={[styles.barTitleText, font(type.l, 600)]}>
                {smallTitle}
              </Text>
            </Animated.View>
          ) : null}
        </View>
      ) : null}

      {bottom ? (
        <View
          pointerEvents="box-none"
          onLayout={(event) => setBottomHeight(event.nativeEvent.layout.height)}
          style={[
            styles.foot,
            { bottom: bottomBlack, left: column.gutterLeft, right: column.gutterRight },
          ]}
        >
          {bottom}
        </View>
      ) : null}
    </View>
    </PageContext.Provider>
  );

  if (!keyboardAvoiding) {
    return body;
  }
  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {body}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    flex: 1,
  },
  // Fallboard's .lib-head
  head: {
    gap: 4,
  },
  title: {
    color: colors.t1,
    lineHeight: Math.round(type.title * 1.15),
  },
  subtitle: {
    color: colors.t2,
  },
  black: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: colors.bg,
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  fill: {
    flex: 1,
  },
  bar: {
    position: 'absolute',
    height: layout.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: layout.gap,
  },
  barSide: {
    minWidth: layout.control,
    flexDirection: 'row',
    gap: layout.gap,
  },
  barSideRight: {
    justifyContent: 'flex-end',
  },
  // between the buttons, centred (Fallboard's .lib-title)
  barTitle: {
    position: 'absolute',
    top: 0,
    left: layout.control + layout.gap,
    right: layout.control + layout.gap,
    height: layout.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barTitleText: {
    color: colors.t1,
    textAlign: 'center',
  },
  foot: {
    position: 'absolute',
    alignItems: 'center',
    gap: layout.gap,
  },
});
