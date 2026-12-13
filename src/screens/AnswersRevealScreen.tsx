import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { AnswerList, type CheckResult, type HapticKind } from '../components/AnswerList';
import { Button } from '../components/Button';
import { FadeInView } from '../components/FadeInView';
import { Hero } from '../components/Hero';
import { Page } from '../components/Page';
import type { UIStrings } from '../i18n';
import { colors, font, gradientFor, type } from '../theme';
import type { Player, Round } from '../types';

type AnswersRevealScreenProps = {
  players: Player[];
  round: Round;
  strings: UIStrings;
  // The pack the question came from ("🧠 Brain Rot"), under it.
  packLabel?: string;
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
  packLabel,
  onReveal,
  onHaptic,
}: AnswersRevealScreenProps) {
  const questionGradient = gradientFor(round.questionPairId);
  const [checkedResults, setCheckedResults] = useState<Record<string, CheckResult>>({});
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
    const everythingKnown = liarsFound === round.impostorIds.length || clearsFound === totalClear;
    if (!everythingKnown || Object.keys(checkedResults).length === 0) {
      return;
    }
    const timeout = setTimeout(onReveal, AUTO_REVEAL_DELAY_MS);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedResults]);

  return (
    <Page
      hero
      header={
        <FadeInView delay={0}>
          <Animated.View style={dimmedStyle}>
            <Hero gradient={questionGradient} title={round.majorityQuestion} subtitle={packLabel} />
          </Animated.View>
        </FadeInView>
      }
      bottom={
        <Animated.View style={dimmedStyle}>
          <Button
            title={round.impostorIds.length === 1 ? strings.revealOne : strings.revealMany}
            variant="main"
            large
            onPress={onReveal}
            style={styles.reveal}
          />
        </Animated.View>
      }
    >
      <View style={styles.list}>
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
            <Text style={[styles.hint, font(type.s)]}>{strings.holdToCheckHint}</Text>
          </Animated.View>
        </FadeInView>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 16,
  },
  hint: {
    color: colors.t2,
    textAlign: 'center',
  },
  reveal: {
    minWidth: 220,
  },
});
