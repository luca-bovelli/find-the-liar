import { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnswerList, type CheckResult, type HapticKind } from '../components/AnswerList';
import { EdgeGlass } from '../components/EdgeGlass';
import { FadeInView } from '../components/FadeInView';
import { GradientCard } from '../components/GradientCard';
import { PrimaryButton } from '../components/PrimaryButton';
import type { UIStrings } from '../i18n';
import { colors, font, gradientFor, spacing } from '../theme';
import type { Player, Round } from '../types';
import { VariableBlurContainer } from '../../modules/variable-blur';

type AnswersRevealScreenProps = {
  players: Player[];
  round: Round;
  strings: UIStrings;
  onReveal: () => void;
  onHaptic: (kind: HapticKind) => void;
};

// How long the last check's animation gets to play before the automatic
// full reveal takes over.
const AUTO_REVEAL_DELAY_MS = 1400;

export function AnswersRevealScreen({
  players,
  round,
  strings,
  onReveal,
  onHaptic,
}: AnswersRevealScreenProps) {
  const questionGradient = gradientFor(round.questionPairId);
  const [checkedResults, setCheckedResults] = useState<Record<string, CheckResult>>({});
  const [footerHeight, setFooterHeight] = useState(96);
  // Spotlight: while a row is held it drives this up and everything that
  // isn't the held row fades into the dark.
  const holdDim = useRef(new Animated.Value(0)).current;
  const dimmedStyle = {
    opacity: holdDim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }),
  };

  const handleCheck = (playerId: string) => {
    const isImpostor = round.impostorIds.includes(playerId);
    onHaptic(isImpostor ? 'success' : 'warning');
    setCheckedResults((current) => ({
      ...current,
      [playerId]: isImpostor ? 'liar' : 'clear',
    }));
  };

  // Once every impostor — or every innocent — has been checked, the rest
  // is known anyway, so the full reveal triggers itself.
  useEffect(() => {
    const liarsFound = round.impostorIds.filter((id) => checkedResults[id]).length;
    const clearsFound = Object.keys(checkedResults).length - liarsFound;
    const totalClear = round.playerOrder.length - round.impostorIds.length;
    const everythingKnown =
      liarsFound === round.impostorIds.length || clearsFound === totalClear;
    if (!everythingKnown || Object.keys(checkedResults).length === 0) {
      return;
    }
    const timeout = setTimeout(onReveal, AUTO_REVEAL_DELAY_MS);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedResults]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.shell}>
        <VariableBlurContainer style={styles.shell} bottomHeight={footerHeight + 44}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: footerHeight + 56 }]}
        >
          <FadeInView delay={0}>
            <Animated.View style={dimmedStyle}>
              <GradientCard
                gradient={questionGradient}
                pattern
                outlined
                style={styles.questionCard}
              >
                <Text style={[styles.question, font(23, 600)]}>{round.majorityQuestion}</Text>
              </GradientCard>
            </Animated.View>
          </FadeInView>

          <AnswerList
            players={players}
            round={round}
            checkable
            checkedResults={checkedResults}
            onCheck={handleCheck}
            holdDim={holdDim}
            liarLabel={strings.liarBadge}
            notLiarLabel={strings.notLiarBadge}
            onHaptic={onHaptic}
            appearFrom={120}
          />

          <FadeInView delay={360}>
            <Animated.View style={dimmedStyle}>
              <Text style={[styles.hint, font(13, 500)]}>{strings.holdToCheckHint}</Text>
            </Animated.View>
          </FadeInView>
        </ScrollView>
        </VariableBlurContainer>

        <Animated.View
          style={[styles.footer, dimmedStyle]}
          onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
        >
          <EdgeGlass edge="bottom" extension={44} />
          <View style={styles.footerInner}>
            <PrimaryButton
              title={round.impostorIds.length === 1 ? strings.revealOne : strings.revealMany}
              onPress={onReveal}
              variant="reveal"
              style={styles.revealButton}
            />
          </View>
        </Animated.View>
      </View>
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
  questionCard: {
    padding: spacing.lg,
    minHeight: 130,
    justifyContent: 'center',
  },
  question: {
    color: colors.white,
    lineHeight: 30,
    textAlign: 'center',
  },
  hint: {
    color: colors.inkFaint,
    textAlign: 'center',
    marginTop: 2,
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
  },
  revealButton: {
    minHeight: 62,
  },
});
