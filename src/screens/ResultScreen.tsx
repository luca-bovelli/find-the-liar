import { useEffect, useRef, useState } from 'react';
import { Animated, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { avatarImages } from '../avatars';
import { AnswerList } from '../components/AnswerList';
import { Confetti } from '../components/Confetti';
import { EdgeGlass } from '../components/EdgeGlass';
import { FadeInView } from '../components/FadeInView';
import { GradientCard } from '../components/GradientCard';
import { PrimaryButton } from '../components/PrimaryButton';
import type { UIStrings } from '../i18n';
import { colors, font, gradients, radii, spacing } from '../theme';
import type { Player, Round } from '../types';
import { VariableBlurContainer } from '../../modules/variable-blur';

type AvatarPlacement = {
  width: number;
  left: number;
  rotate: number;
  // 0 at the center, 1 at the edges — edge avatars sink deeper.
  depth: number;
  zIndex: number;
};

// The portraits have transparent backgrounds, so multiple liars layer into
// one composition: spread across the card, center on top and effectively
// raised, outer ones rotated outwards.
function buildLiarComposition(count: number): AvatarPlacement[] {
  if (count <= 1) {
    return [{ width: 1, left: 0, rotate: 0, depth: 0, zIndex: 10 }];
  }
  // Generous widths keep the characters big; subjects sit centered in
  // their frames, so image rectangles may overlap heavily and run past
  // the card sides (the card clips them) without subjects colliding.
  const baseWidth = Math.min(1, 1.3 / Math.sqrt(count));
  const center = (count - 1) / 2;
  return Array.from({ length: count }, (_, index) => {
    const t = (index - center) / center;
    // Outer avatars shrink via width (not a scale transform) so their
    // bottom anchor stays put.
    const width = baseWidth * (1 - 0.06 * Math.abs(t));
    const centerX = (index + 1) / (count + 1);
    return {
      width,
      left: centerX - width / 2,
      rotate: t * 8,
      depth: Math.abs(t),
      zIndex: 10 + count - Math.round(Math.abs(index - center) * 2),
    };
  });
}

type ResultScreenProps = {
  players: Player[];
  round: Round;
  strings: UIStrings;
  onNextRound: () => void;
  onBackToPlayers: () => void;
};

export function ResultScreen({
  players,
  round,
  strings,
  onNextRound,
  onBackToPlayers,
}: ResultScreenProps) {
  const impostors = round.impostorIds
    .map((id) => players.find((player) => player.id === id))
    .filter((player): player is Player => Boolean(player));
  const plural = impostors.length !== 1;
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [footerHeight, setFooterHeight] = useState(140);
  const liarNames = impostors.map((player) => player.name).join(' & ');
  // One line, always: shrink with length first (works on web too), let
  // native squeeze further via adjustsFontSizeToFit, then ellipsize.
  const nameSize =
    liarNames.length <= 16 ? 30 : liarNames.length <= 24 ? 25 : liarNames.length <= 34 ? 21 : 18;

  const entrance = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.spring(entrance, {
      toValue: 1,
      delay: 450,
      friction: 6,
      tension: 40,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.shell}>
        <VariableBlurContainer style={styles.shell} bottomHeight={footerHeight + 44}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: footerHeight + 56 }]}
        >
          <Animated.View
            style={{
              opacity: entrance,
              transform: [
                {
                  scale: entrance.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.5, 1],
                  }),
                },
              ],
            }}
          >
            <GradientCard
              gradient={gradients.reveal}
              pattern
              outlined
              tilt={-1.5}
              style={styles.liarCard}
            >
              <View
                style={styles.liarStage}
                pointerEvents="none"
                onLayout={(event) => setStage(event.nativeEvent.layout)}
              >
                {stage.width > 0
                  ? impostors.map((player, index) => {
                      const placement = buildLiarComposition(impostors.length)[index];
                      // Everything in measured pixels — percentage widths +
                      // aspectRatio silently fail here on web and render the
                      // image at its natural height.
                      const width = placement.width * stage.width;
                      const height = width * 0.75;
                      // Rotation (pivoting on the bottom edge) lifts a bottom
                      // corner by half the width times sin(angle); sink at
                      // least that far so the image's hard bottom edge stays
                      // hidden below the card.
                      const rotationLift =
                        (width / 2) *
                        Math.sin((Math.abs(placement.rotate) * Math.PI) / 180);
                      const bottom = -(rotationLift + 10 + placement.depth * 0.05 * stage.height);
                      return (
                        <Image
                          key={player.id}
                          source={
                            avatarImages[
                              (round.avatarIndexByPlayerId[player.id] ?? 0) %
                                avatarImages.length
                            ]
                          }
                          style={{
                            position: 'absolute',
                            left: placement.left * stage.width,
                            bottom,
                            width,
                            height,
                            zIndex: placement.zIndex,
                            transformOrigin: '50% 100%',
                            transform: [{ rotate: `${placement.rotate}deg` }],
                          }}
                          resizeMode="contain"
                          accessibilityIgnoresInvertColors
                        />
                      );
                    })
                  : null}
              </View>
              <LinearGradient
                colors={['transparent', 'rgba(0, 0, 0, 0.82)']}
                style={styles.liarFade}
                pointerEvents="none"
              />
              <View style={styles.liarTextWrap}>
                <Text style={[styles.liarBadge, font(12, 700)]}>
                  {plural ? strings.theLiars : strings.theLiar}
                </Text>
                <Text
                  style={[styles.liarNames, font(nameSize, 700)]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                >
                  {liarNames}
                </Text>
              </View>
            </GradientCard>
          </Animated.View>

          <View style={styles.questionsGrid}>
            <FadeInView delay={650}>
              <View style={styles.questionCard}>
                <Text style={[styles.questionLabel, font(11, 600)]}>{strings.everyone}</Text>
                <Text style={[styles.question, font(17, 500)]}>{round.majorityQuestion}</Text>
              </View>
            </FadeInView>
            <FadeInView delay={730}>
              <View style={[styles.questionCard, styles.alternateCard]}>
                <Text
                  style={[styles.questionLabel, styles.alternateLabel, font(11, 600)]}
                >
                  {plural ? strings.theLiars : strings.theLiar}
                </Text>
                <Text style={[styles.question, font(17, 500)]}>{round.alternateQuestion}</Text>
              </View>
            </FadeInView>
          </View>

          <AnswerList
            players={players}
            round={round}
            revealRoles
            liarLabel={strings.liarBadge}
            appearFrom={820}
          />
        </ScrollView>
        </VariableBlurContainer>

        <View
          style={styles.footer}
          onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
        >
          <EdgeGlass edge="bottom" extension={44} />
          <View style={styles.footerInner}>
            <PrimaryButton
              title={strings.playAgain}
              onPress={onNextRound}
              style={styles.primaryAction}
            />
            <PrimaryButton
              title={strings.exit}
              onPress={onBackToPlayers}
              variant="ghost"
              style={styles.secondaryAction}
            />
          </View>
        </View>
      </View>
      <Confetti delay={500} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  shell: {
    flex: 1,
  },
  content: {
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  liarCard: {
    minHeight: 300,
    justifyContent: 'flex-end',
  },
  liarStage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  liarFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 130,
  },
  liarTextWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.sm,
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  liarBadge: {
    color: 'rgba(255, 255, 255, 0.85)',
    letterSpacing: 2,
  },
  liarNames: {
    color: colors.white,
    textAlign: 'center',
    marginTop: 2,
  },
  questionsGrid: {
    gap: spacing.sm,
  },
  questionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  alternateCard: {
    backgroundColor: '#2A1A21',
  },
  questionLabel: {
    color: colors.inkMuted,
    letterSpacing: 1.4,
  },
  alternateLabel: {
    color: colors.danger,
  },
  question: {
    color: colors.ink,
    lineHeight: 23,
    marginTop: 5,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  footerInner: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  primaryAction: {
    minHeight: 60,
  },
  secondaryAction: {
    minHeight: 48,
  },
});
