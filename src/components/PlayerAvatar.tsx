import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

const avatarColors = ['#D9CEFF', '#FFD5E1', '#CBECE0', '#FFE0BC', '#CFE1FF', '#F1D2FF'];

type PlayerAvatarProps = {
  name: string;
  seed: string;
  size?: number;
  highlighted?: boolean;
};

function colorFor(seed: string): string {
  const sum = [...seed].reduce((total, character) => total + character.charCodeAt(0), 0);
  return avatarColors[sum % avatarColors.length];
}

export function PlayerAvatar({
  name,
  seed,
  size = 44,
  highlighted = false,
}: PlayerAvatarProps) {
  const initial = name.trim().slice(0, 1).toUpperCase() || '?';
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: highlighted ? colors.danger : colorFor(seed),
        },
      ]}
    >
      <Text
        style={[
          styles.initial,
          { fontSize: size * 0.42, color: highlighted ? colors.white : colors.ink },
        ]}
      >
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontWeight: '900',
  },
});
