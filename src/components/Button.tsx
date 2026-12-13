import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, font, layout, opacity, type } from '../theme';
import { Glass } from './Glass';
import { Icon, type IconName } from './Icon';
import { PressableScale, PressPill } from './PressableScale';

// Fallboard's buttons (.btn): one white for the main action, the rest flat
// on the lane grey, or glass where they float over the page; every one a
// pill. Flat ones show a press as a wash and stay put; glass ones, and the
// main action floating at a page's foot (as the player's .play), grow 2 px
// and show a highlight 4 px inside their edge.
export type ButtonVariant = 'main' | 'flat' | 'glass' | 'danger';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  // 56 px instead of 44: the one main action floating at the foot of a page,
  // sized as Fallboard's play button.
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
  const main = variant === 'main';
  const ink = main ? colors.bg : variant === 'danger' ? colors.danger : colors.t1;
  const inactive = disabled || loading;
  const floats = variant === 'glass' || large;
  // .btn: 0 18px; .btn.main with its icon: 0 22px 0 18px
  const shape = {
    height,
    minWidth: height,
    borderRadius: height / 2,
    paddingLeft: large ? 24 : 18,
    paddingRight: large ? 28 : icon && main ? 22 : 18,
  };

  const content = loading ? (
    <ActivityIndicator color={ink} />
  ) : (
    <View style={styles.content}>
      {icon ? <Icon name={icon} size={large ? 20 : 18} color={ink} stroke={1.8} /> : null}
      <Text style={[font(large ? type.field : type.m, 600), { color: ink }]} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
  const pill = <PressPill inset={floats ? 4 : 0} ink={main ? 'dark' : 'light'} />;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      grows={floats}
      containerStyle={style}
      style={inactive && styles.inactive}
    >
      {variant === 'glass' ? (
        <Glass style={[styles.base, shape]}>
          {pill}
          {content}
        </Glass>
      ) : (
        <View
          style={[
            styles.base,
            shape,
            { backgroundColor: main ? colors.t1 : colors.lane },
          ]}
        >
          {pill}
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
  // 'glass': the round glass control (44 px) at a page's corners; 'main':
  // Fallboard's white play button (56 px).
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
  const main = variant === 'main';
  const size = main ? layout.play : layout.control;
  const shape = { width: size, height: size, borderRadius: size / 2 };
  const glyph = (
    <Icon name={icon} size={main ? 24 : 20} color={iconColor ?? (main ? colors.bg : colors.t1)} />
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
      {main ? (
        <View style={[styles.base, shape, { backgroundColor: colors.t1 }]}>
          <PressPill ink="dark" />
          {glyph}
        </View>
      ) : (
        <Glass style={[styles.base, shape]}>
          <PressPill />
          {glyph}
        </Glass>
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
  inactive: {
    opacity: opacity.dim,
  },
});
