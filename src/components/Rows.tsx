import { Children, createContext, useContext, useState, type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
  type AccessibilityActionInfo,
  type AccessibilityRole,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, font, layout, opacity, type } from '../theme';
import { Icon } from './Icon';
import { PressableScale, PressPill } from './PressableScale';
import { Squircle } from './Squircle';

const ROW_PAD = 12;

// A row tells its section while it is pressed or hovered, so the hairlines
// either side of it give way to its wash (Fallboard's .row:hover::before).
type Slot = { index: number; light: (index: number, on: boolean) => void };
const SlotContext = createContext<Slot | null>(null);

type SectionProps = {
  children: ReactNode;
  // Fallboard's section heading (h2, 20 px).
  title?: string;
  // Rendered at the right end of the heading line.
  titleAside?: ReactNode;
  footer?: string;
  // Where the hairlines between rows start: under the text, or past a cover.
  inset?: 'text' | 'cover';
  style?: StyleProp<ViewStyle>;
};

// Fallboard's lists (.rows): plain rows on the page with hairlines between
// them. The rows reach 12 px past the column so their text lines up with the
// page's edge and their pressed wash has room around it.
export function Section({ children, title, titleAside, footer, inset = 'text', style }: SectionProps) {
  const rows = Children.toArray(children).filter(Boolean);
  const [lit, setLit] = useState<number | null>(null);
  const hairlineLeft = inset === 'cover' ? ROW_PAD + layout.cover + ROW_PAD : ROW_PAD;
  const light = (index: number, on: boolean) =>
    setLit((current) => (on ? index : current === index ? null : current));
  return (
    <View style={[styles.section, style]}>
      {title || titleAside ? (
        <View style={styles.heading}>
          <Text style={[styles.headingText, font(type.h, 650)]} numberOfLines={1}>
            {title}
          </Text>
          {titleAside}
        </View>
      ) : null}
      <View style={styles.rows}>
        {rows.map((row, index) => (
          <View key={(row as { key?: string }).key ?? index}>
            {index > 0 ? (
              <View
                style={[
                  styles.hairline,
                  { marginLeft: hairlineLeft },
                  (lit === index || lit === index - 1) && styles.hairlineHidden,
                ]}
              />
            ) : null}
            <SlotContext.Provider value={{ index, light }}>{row}</SlotContext.Provider>
          </View>
        ))}
      </View>
      {footer ? <Text style={[styles.footer, font(type.s)]}>{footer}</Text> : null}
    </View>
  );
}

type RowProps = {
  title?: string;
  subtitle?: string;
  titleColor?: string;
  // A cover at the start: an avatar, an emoji tile, an icon tile.
  cover?: ReactNode;
  // Custom main content in place of title and subtitle.
  children?: ReactNode;
  // Values, badges or a control at the end.
  aside?: ReactNode;
  chevron?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: { checked?: boolean; selected?: boolean; disabled?: boolean };
  accessibilityLabel?: string;
  accessibilityActions?: AccessibilityActionInfo[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
};

export function Row({
  title,
  subtitle,
  titleColor = colors.t1,
  cover,
  children,
  aside,
  chevron = false,
  onPress,
  onLongPress,
  disabled = false,
  accessibilityRole,
  accessibilityState,
  accessibilityLabel,
  accessibilityActions,
  onAccessibilityAction,
}: RowProps) {
  const slot = useContext(SlotContext);
  const single = !subtitle && !children;
  const inner = (
    <>
      {cover}
      <View style={styles.main}>
        {children ?? (
          <>
            <Text
              numberOfLines={1}
              style={[font(type.l, single ? 500 : 600), { color: titleColor }]}
            >
              {title}
            </Text>
            {subtitle ? (
              <Text numberOfLines={1} style={[styles.subtitle, font(type.s)]}>
                {subtitle}
              </Text>
            ) : null}
          </>
        )}
      </View>
      {aside ? <View style={styles.aside}>{aside}</View> : null}
      {chevron ? <Icon name="forward" size={16} opacity={opacity.inactive} /> : null}
    </>
  );

  const rowStyle = [styles.row, { minHeight: single ? 48 : 58 }];
  if (!onPress) {
    return <View style={rowStyle}>{inner}</View>;
  }
  const lit = (on: boolean) => slot?.light(slot.index, on);
  return (
    <PressableScale
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityState={accessibilityState}
      // react-native-web reads the aria props, not accessibilityState
      aria-checked={accessibilityState?.checked}
      aria-selected={accessibilityState?.selected}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      disabled={disabled}
      grows={false}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => lit(true)}
      onPressOut={() => setTimeout(() => lit(false), layout.pressHold)}
      onHoverIn={() => lit(true)}
      onHoverOut={() => lit(false)}
      style={[rowStyle, disabled && styles.disabled]}
    >
      {/* a row with a cover: its wash as far from the cover at the sides as
          above and below it (8 px), its corner concentric with the cover's */}
      <PressPill
        inset={cover ? { horizontal: 4, vertical: 0 } : 0}
        radius={cover ? 16 : layout.rRow}
      />
      {inner}
    </PressableScale>
  );
}

// A square tile for a row's cover: an emoji or an icon on the flat lane
// grey, shaped as Fallboard's covers in a list.
export function CoverTile({ children }: { children: ReactNode }) {
  return <Squircle style={styles.tile}>{children}</Squircle>;
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: layout.gap,
    minHeight: 28,
  },
  headingText: {
    flex: 1,
    color: colors.t1,
  },
  rows: {
    marginHorizontal: -ROW_PAD,
  },
  hairline: {
    height: 1,
    marginRight: ROW_PAD,
    backgroundColor: colors.grid2,
  },
  hairlineHidden: {
    opacity: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: ROW_PAD,
    borderRadius: layout.rRow,
  },
  disabled: {
    opacity: opacity.dim,
  },
  main: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  subtitle: {
    color: colors.t2,
    marginTop: 2,
  },
  aside: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.gap,
  },
  footer: {
    color: colors.t2,
    lineHeight: 18,
  },
  tile: {
    width: layout.cover,
    height: layout.cover,
    borderRadius: layout.rCover,
    backgroundColor: colors.lane,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
