import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, font, radii, spacing } from '../theme';

// iOS-style inset grouped list: one rounded container, rows divided by
// hairlines inset from the left, optional uppercase header and footer.
type ListGroupProps = {
  children: ReactNode;
  header?: string;
  // Rendered at the right end of the header line (e.g. an icon button).
  headerAccessory?: ReactNode;
  footer?: string;
  style?: object;
};

export function ListGroup({ children, header, headerAccessory, footer, style }: ListGroupProps) {
  const rows = Children.toArray(children).filter(Boolean);
  return (
    <View style={style}>
      {header || headerAccessory ? (
        <View style={styles.headerRow}>
          <Text style={[styles.header, font(13, 500)]}>{header?.toUpperCase()}</Text>
          {headerAccessory}
        </View>
      ) : null}
      <View style={styles.group}>
        {rows.map((row, index) => (
          <View key={index}>
            {row}
            {index < rows.length - 1 ? <View style={styles.separator} /> : null}
          </View>
        ))}
      </View>
      {footer ? <Text style={[styles.footer, font(13, 400)]}>{footer}</Text> : null}
    </View>
  );
}

type ListRowProps = {
  // Simple text row; use children for custom left content instead.
  label?: string;
  children?: ReactNode;
  // Right side: a value text, a control, or a standard accessory.
  value?: string;
  accessory?: 'chevron' | 'checkmark' | 'none';
  right?: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  // Tinted (interactive) or destructive text rows, like iOS action rows.
  tinted?: boolean;
  destructive?: boolean;
  accessibilityRole?: 'button' | 'checkbox';
  accessibilityState?: { checked?: boolean; selected?: boolean };
  accessibilityLabel?: string;
  minHeight?: number;
};

export function ListRow({
  label,
  children,
  value,
  accessory = 'none',
  right,
  onPress,
  disabled = false,
  tinted = false,
  destructive = false,
  accessibilityRole,
  accessibilityState,
  accessibilityLabel,
  minHeight = 50,
}: ListRowProps) {
  const inner = (
    <>
      <View style={styles.rowContent}>
        {children ?? (
          <Text
            style={[
              styles.label,
              tinted && styles.tintedLabel,
              destructive && styles.destructiveLabel,
              font(16, tinted || destructive ? 500 : 400),
            ]}
          >
            {label}
          </Text>
        )}
      </View>
      {value ? <Text style={[styles.value, font(16, 400)]}>{value}</Text> : null}
      {right}
      {accessory === 'chevron' ? (
        <Ionicons
          name="chevron-forward"
          size={17}
          color={colors.inkFaint}
          style={styles.accessory}
        />
      ) : null}
      {accessory === 'checkmark' ? (
        <Ionicons
          name="checkmark"
          size={20}
          color={colors.accent}
          style={styles.accessory}
        />
      ) : null}
    </>
  );

  if (!onPress) {
    return <View style={[styles.row, { minHeight }]}>{inner}</View>;
  }
  // iOS rows highlight on touch; they don't squish.
  return (
    <Pressable
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityState={accessibilityState}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { minHeight },
        pressed && styles.rowPressed,
        disabled && styles.rowDisabled,
      ]}
    >
      {inner}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    marginBottom: 7,
  },
  header: {
    color: colors.inkMuted,
    letterSpacing: 0.6,
  },
  footer: {
    color: colors.inkFaint,
    paddingHorizontal: spacing.md,
    marginTop: 7,
    lineHeight: 17,
  },
  group: {
    borderRadius: radii.group,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
    marginLeft: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  rowPressed: {
    backgroundColor: colors.surfaceRaised,
  },
  rowDisabled: {
    opacity: 0.4,
  },
  rowContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    color: colors.ink,
  },
  tintedLabel: {
    color: colors.accent,
  },
  destructiveLabel: {
    color: colors.danger,
  },
  value: {
    color: colors.inkMuted,
    marginLeft: 8,
  },
  accessory: {
    marginLeft: 8,
  },
});
