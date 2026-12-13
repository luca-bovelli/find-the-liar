import { Children, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type AccessibilityRole,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, font, layout, opacity, type } from '../theme';
import { Icon } from './Icon';

const ROW_PAD = 12;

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

// Fallboard's lists: plain rows on the page with hairlines between them. The
// rows reach 12 px past the column so their text lines up with the page's
// edge and their pressed wash has room around it.
export function Section({ children, title, titleAside, footer, inset = 'text', style }: SectionProps) {
  const rows = Children.toArray(children).filter(Boolean);
  const hairlineLeft = inset === 'cover' ? ROW_PAD + layout.cover + ROW_PAD : ROW_PAD;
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
          <View key={index}>
            {index > 0 ? <View style={[styles.hairline, { marginLeft: hairlineLeft }]} /> : null}
            {row}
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
  disabled?: boolean;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: { checked?: boolean; selected?: boolean; disabled?: boolean };
  accessibilityLabel?: string;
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
  disabled = false,
  accessibilityRole,
  accessibilityState,
  accessibilityLabel,
}: RowProps) {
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
  return (
    <Pressable
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityState={accessibilityState}
      accessibilityLabel={accessibilityLabel ?? title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        rowStyle,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {inner}
    </Pressable>
  );
}

// A square tile for a row's cover: an emoji or an icon on the flat lane grey.
export function CoverTile({ children }: { children: ReactNode }) {
  return <View style={styles.tile}>{children}</View>;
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: ROW_PAD,
    borderRadius: layout.rRow,
  },
  pressed: {
    backgroundColor: colors.wash,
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
    borderRadius: 12,
    backgroundColor: colors.lane,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
