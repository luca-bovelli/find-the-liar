import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, font, layout, opacity } from '../theme';
import { Glass } from './Glass';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

// Fallboard's buttons (.btn): one white for the main action, the rest flat
// (or glass, where they float over content); every one a pill.
export type ButtonVariant = 'main' | 'flat' | 'glass' | 'danger';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  // 56 px instead of 44: the one main action floating at the foot of a page.
  large?: boolean;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

export function Button({
  title,
  onPress,
  variant = 'flat',
  icon,
  large = false,
  disabled = false,
  loading = false,
  style,
  accessibilityHint,
}: ButtonProps) {
  const height = large ? layout.play : layout.control;
  const ink = variant === 'main' ? colors.bg : variant === 'danger' ? colors.danger : colors.t1;
  const inactive = disabled || loading;
  const shape = {
    height,
    borderRadius: height / 2,
    paddingLeft: icon ? (large ? 24 : 18) : large ? 28 : 18,
    paddingRight: icon ? (large ? 28 : 22) : large ? 28 : 18,
  };

  const content = loading ? (
    <ActivityIndicator color={ink} />
  ) : (
    <View style={styles.content}>
      {icon ? <Icon name={icon} size={large ? 20 : 18} color={ink} /> : null}
      <Text style={[font(large ? 16 : 14, 600), { color: ink }]} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      containerStyle={style}
      style={inactive && styles.inactive}
    >
      {variant === 'glass' ? (
        <Glass style={[styles.base, shape]}>{content}</Glass>
      ) : (
        <View
          style={[
            styles.base,
            shape,
            { backgroundColor: variant === 'main' ? colors.t1 : colors.lane },
          ]}
        >
          {content}
        </View>
      )}
    </PressableScale>
  );
}

type RoundButtonProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  // 'main' is Fallboard's white play button (56 px); 'glass' the round
  // glass control (48 px) floating at a page's corners.
  variant?: 'glass' | 'main';
  disabled?: boolean;
  iconColor?: string;
};

export function RoundButton({
  icon,
  label,
  onPress,
  variant = 'glass',
  disabled = false,
  iconColor,
}: RoundButtonProps) {
  const size = variant === 'main' ? layout.play : layout.round;
  const shape = { width: size, height: size, borderRadius: size / 2 };
  const glyph = (
    <Icon
      name={icon}
      size={variant === 'main' ? 24 : 20}
      color={iconColor ?? (variant === 'main' ? colors.bg : colors.t1)}
    />
  );
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={disabled && styles.inactive}
    >
      {variant === 'main' ? (
        <View style={[styles.round, shape, { backgroundColor: colors.t1 }]}>{glyph}</View>
      ) : (
        <Glass style={[styles.round, shape]}>{glyph}</Glass>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: layout.gap,
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactive: {
    opacity: opacity.dim,
  },
});
