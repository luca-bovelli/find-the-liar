import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, font, gradients, radii, type GradientPair } from '../theme';
import { PressableScale } from './PressableScale';

type ButtonVariant = 'primary' | 'reveal' | 'secondary' | 'ghost';

const gradientByVariant: Partial<Record<ButtonVariant, GradientPair>> = {
  primary: gradients.cta,
  reveal: gradients.reveal,
};

type PrimaryButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: ButtonVariant;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

export function PrimaryButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
  icon,
  style,
  accessibilityHint,
}: PrimaryButtonProps) {
  const gradient = gradientByVariant[variant];
  const inactive = disabled || loading;

  const inner = loading ? (
    <ActivityIndicator color={gradient ? colors.white : colors.ink} />
  ) : (
    <View style={styles.content}>
      {icon}
      <Text style={[styles.label, font(17, 600), !gradient && styles.quietLabel]}>
        {title}
      </Text>
    </View>
  );

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      scaleTo={0.97}
      style={[
        styles.base,
        variant === 'secondary' && styles.secondary,
        inactive && styles.disabled,
        style,
      ]}
    >
      {gradient ? (
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.fill}
        >
          {inner}
        </LinearGradient>
      ) : (
        <View style={styles.fill}>{inner}</View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    // iOS filled-button proportions.
    borderRadius: 14,
    overflow: 'hidden',
  },
  secondary: {
    backgroundColor: colors.surfaceRaised,
  },
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 14,
  },
  disabled: {
    opacity: 0.35,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  label: {
    color: colors.white,
  },
  quietLabel: {
    color: colors.ink,
  },
});
