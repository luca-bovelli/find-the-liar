import { useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ScrollViewProps,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, layout, type, underTop } from '../theme';

type PageProps = {
  children: ReactNode;
  // A large title heads the page and, once it has scrolled up under the top
  // controls, shows small in the bar's middle, as iOS (and Fallboard) do.
  title?: string;
  // Content in place of the large title (the home screen's logo, a pack's
  // name field). The bar title then only shows when `barTitle` is given.
  header?: ReactNode;
  barTitle?: string;
  // Round glass controls in the top corners.
  left?: ReactNode;
  right?: ReactNode;
  // Controls floating at the foot of the page (its one main action).
  bottom?: ReactNode;
  keyboardAvoiding?: boolean;
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
};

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

// Fallboard's page: the content is flat on black and scrolls under the
// controls, which float over it on glass; the content fades to black under
// them.
export function Page({
  children,
  title,
  header,
  barTitle,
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

  const smallTitle = title ?? barTitle;
  // Content starts clear of the top controls, or an edge below the top of
  // the screen on a page without any.
  const hasBar = Boolean(left || right || smallTitle);
  const top = insets.top + (hasBar ? underTop : layout.edge);
  const footTop = layout.edge + bottomHeight + layout.edge;
  // The large title is fully under the controls once the page has scrolled
  // its own height: the small one fades in over the next 16 px.
  const barTitleOpacity = scrollY.interpolate({
    inputRange: [titleHeight - 8, titleHeight + 8],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const body = (
    <View style={styles.page}>
      <Animated.ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: true,
        })}
        contentContainerStyle={{
          paddingTop: top,
          paddingBottom: (bottom ? footTop : layout.edge * 2) + insets.bottom,
          paddingLeft: column.paddingLeft,
          paddingRight: column.paddingRight,
        }}
      >
        <View onLayout={(event) => setTitleHeight(event.nativeEvent.layout.height)}>
          {header ?? (title ? <Text style={[styles.title, font(type.title, 700)]}>{title}</Text> : null)}
        </View>
        {children}
      </Animated.ScrollView>

      {/* The content fades to black under the controls: solid behind them,
          clear again where the content starts at rest. */}
      <LinearGradient
        pointerEvents="none"
        colors={['#000000', '#000000', 'rgba(0, 0, 0, 0.9)', 'rgba(0, 0, 0, 0)']}
        locations={hasBar ? [0, (insets.top + 58) / top, (insets.top + 68) / top, 1] : [0, 0.5, 0.75, 1]}
        style={[styles.fadeTop, { height: top }]}
      />
      {bottom ? (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.9)', '#000000', '#000000']}
          locations={[
            0,
            layout.edge / (footTop + insets.bottom),
            (layout.edge + bottomHeight * 0.34) / (footTop + insets.bottom),
            1,
          ]}
          style={[styles.fadeBottom, { height: footTop + insets.bottom }]}
        />
      ) : null}

      {hasBar ? (
      <View
        pointerEvents="box-none"
        style={[
          styles.bar,
          {
            top: insets.top + layout.edge,
            left: column.gutterLeft,
            right: column.gutterRight,
          },
        ]}
      >
        <View style={styles.barSide}>{left}</View>
        {smallTitle ? (
          <Animated.Text
            numberOfLines={1}
            style={[styles.barTitle, font(type.l, 600), { opacity: barTitleOpacity }]}
          >
            {smallTitle}
          </Animated.Text>
        ) : (
          <View style={styles.barTitle} />
        )}
        <View style={[styles.barSide, styles.barSideRight]}>{right}</View>
      </View>
      ) : null}

      {bottom ? (
        <View
          pointerEvents="box-none"
          onLayout={(event) => setBottomHeight(event.nativeEvent.layout.height)}
          style={[
            styles.foot,
            {
              bottom: insets.bottom + layout.edge,
              left: column.gutterLeft,
              right: column.gutterRight,
            },
          ]}
        >
          {bottom}
        </View>
      ) : null}
    </View>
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
  title: {
    color: colors.t1,
    lineHeight: Math.round(type.title * 1.15),
    marginBottom: 24,
  },
  fadeTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  fadeBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  bar: {
    position: 'absolute',
    height: layout.round,
    flexDirection: 'row',
    alignItems: 'center',
  },
  barSide: {
    minWidth: layout.round,
    flexDirection: 'row',
    gap: layout.gap,
  },
  barSideRight: {
    justifyContent: 'flex-end',
  },
  barTitle: {
    flex: 1,
    color: colors.t1,
    textAlign: 'center',
    paddingHorizontal: layout.gap,
  },
  foot: {
    position: 'absolute',
    alignItems: 'center',
    gap: layout.gap,
  },
});
