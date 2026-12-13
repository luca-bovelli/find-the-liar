import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { avatarImages } from '../avatars';
import { colors, font, gradientFor, layout } from '../theme';
import { Squircle } from './Squircle';

type AvatarProps = {
  name: string;
  seed: string;
  avatarIndex?: number;
  size?: number;
};

// The portraits are wide 4:3 upper-body shots with the face in the top half.
// In a small square tile we crop to the face: scale the image up and anchor
// it to the top, letting the tile clip the sides and lower body.
const FACE_ZOOM = 1.45;

// With an avatarIndex (assigned per round) this shows one of the character
// portraits; without one it falls back to an initial on its gradient. A
// cover in a list, so Fallboard's: 8 px corners at 44 px, a squircle.
export function Avatar({ name, seed, avatarIndex, size = layout.cover }: AvatarProps) {
  const image = avatarIndex !== undefined
    ? avatarImages[avatarIndex % avatarImages.length]
    : undefined;
  const initial = name.trim().slice(0, 1).toUpperCase() || '?';

  return (
    <Squircle
      style={[
        styles.base,
        { width: size, height: size, borderRadius: (size * layout.rCover) / layout.cover },
        !image && styles.centered,
      ]}
    >
      <LinearGradient
        colors={gradientFor(seed)}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {image ? (
        <Image
          source={image}
          style={{ width: size * (4 / 3) * FACE_ZOOM, height: size * FACE_ZOOM }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Text style={[styles.initial, font(size * 0.44, 600)]}>{initial}</Text>
      )}
    </Squircle>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    overflow: 'hidden',
  },
  centered: {
    justifyContent: 'center',
  },
  initial: {
    color: colors.white,
  },
});
