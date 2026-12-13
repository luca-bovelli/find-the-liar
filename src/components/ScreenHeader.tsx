import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, font } from '../theme';
import { Logo } from './Logo';
import { PressableScale } from './PressableScale';

type IconAction = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
};

type ScreenHeaderProps = {
  title?: string;
  logo?: boolean;
  onBack?: () => void;
  rightAction?: IconAction;
  // iOS large-title layout: compact back row, big bold title underneath.
  large?: boolean;
};

export function ScreenHeader({
  title,
  logo = false,
  onBack,
  rightAction,
  large = false,
}: ScreenHeaderProps) {
  const backButton = onBack ? (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Go back"
      hitSlop={12}
      onPress={onBack}
      scaleTo={0.88}
      style={styles.backButton}
    >
      <Ionicons name="chevron-back" size={26} color={colors.accent} />
    </PressableScale>
  ) : null;

  if (large) {
    return (
      <View style={styles.largeWrap}>
        <View style={styles.topRow}>
          {backButton}
          {rightAction ? (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={rightAction.label}
              hitSlop={12}
              onPress={rightAction.onPress}
              scaleTo={0.88}
              style={styles.iconButton}
            >
              <Ionicons name={rightAction.icon} size={20} color={colors.ink} />
            </PressableScale>
          ) : (
            <View />
          )}
        </View>
        {title ? <Text style={[styles.largeTitle, font(31, 700)]}>{title}</Text> : null}
      </View>
    );
  }

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {backButton ?? (logo ? <Logo width={118} /> : null)}
        {title && !logo ? (
          <Text style={[styles.title, font(20, 600)]}>{title}</Text>
        ) : null}
      </View>
      {rightAction ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={rightAction.label}
          hitSlop={12}
          onPress={rightAction.onPress}
          scaleTo={0.88}
          style={styles.iconButton}
        >
          <Ionicons name={rightAction.icon} size={20} color={colors.ink} />
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  largeWrap: {
    paddingTop: 6,
    paddingBottom: 10,
  },
  topRow: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  largeTitle: {
    color: colors.ink,
    marginTop: 2,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    color: colors.ink,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
