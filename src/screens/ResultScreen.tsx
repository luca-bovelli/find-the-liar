import { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { avatarImages } from '../avatars';
import { AnswerList } from '../components/AnswerList';
import { Confetti } from '../components/Confetti';
import { FadeInView } from '../components/FadeInView';
import { GradientCard } from '../components/GradientCard';
import { Button } from '../components/Button';
import { Page } from '../components/Page';
import { Squircle } from '../components/Squircle';
import type { UIStrings } from '../i18n';
import { colors, font, gradients, layout, type } from '../theme';
import type { Player, Round } from '../types';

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

  const liarCard = (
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
                  (width / 2) * Math.sin((Math.abs(placement.rotate) * Math.PI) / 180);
                const bottom = -(rotationLift + 10 + placement.depth * 0.05 * stage.height);
                return (
                  <Image
                    key={player.id}
                    source={
                      avatarImages[
                        (round.avatarIndexByPlayerId[player.id] ?? 0) % avatarImages.length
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
  );

  return (
    <View style={styles.shell}>
      <Page
        header={<View style={styles.head}>{liarCard}</View>}
        bottom={
          <View style={styles.actions}>
            <Button title={strings.exit} variant="glass" large onPress={onBackToPlayers} />
            <Button
              title={strings.playAgain}
              icon="play"
              variant="main"
              large
              onPress={onNextRound}
            />
          </View>
        }
      >
        <View style={styles.questions}>
          <FadeInView delay={650}>
            <Squircle style={styles.questionCard}>
              <Text style={[styles.questionLabel, font(type.xs, 600)]}>{strings.everyoneLabel}</Text>
              <Text style={[styles.question, font(type.l)]}>{round.majorityQuestion}</Text>
            </Squircle>
          </FadeInView>
          <FadeInView delay={730}>
            <Squircle style={[styles.questionCard, styles.alternateCard]}>
              <Text style={[styles.questionLabel, styles.alternateLabel, font(type.xs, 600)]}>
                {plural ? strings.liarsLabel : strings.liarLabel}
              </Text>
              <Text style={[styles.question, font(type.l)]}>{round.alternateQuestion}</Text>
            </Squircle>
          </FadeInView>
        </View>

        <AnswerList
          players={players}
          round={round}
          revealRoles
          liarLabel={strings.liarBadge}
          appearFrom={820}
        />
      </Page>
      <Confetti delay={500} />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  head: {},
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
    bottom: 10,
    alignItems: 'center',
    paddingHorizontal: layout.edge,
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
  // Fallboard's facts (.facts): a small label above its value (11 px 600 in
  // grey, then 15 px), here on flat lane cards.
  questions: {
    gap: layout.gap,
  },
  questionCard: {
    backgroundColor: colors.lane,
    borderRadius: layout.rCard,
    padding: layout.edge,
  },
  alternateCard: {
    backgroundColor: '#2B0F15',
  },
  questionLabel: {
    color: colors.t2,
  },
  alternateLabel: {
    color: colors.danger,
  },
  question: {
    color: colors.t1,
    lineHeight: 21,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: layout.gap,
  },
});
