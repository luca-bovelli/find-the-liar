import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnswerList } from '../components/AnswerList';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, radii, spacing } from '../theme';
import type { Player, Round } from '../types';

type AnswersRevealScreenProps = {
  players: Player[];
  round: Round;
  onReveal: () => void;
};

export function AnswersRevealScreen({
  players,
  round,
  onReveal,
}: AnswersRevealScreenProps) {
  const confirmReveal = () => {
    Alert.alert(
      round.impostorIds.length === 1 ? 'Reveal the liar?' : 'Reveal the liars?',
      'Make sure everyone has finished discussing and voting first.',
      [
        { text: 'Not yet', style: 'cancel' },
        { text: 'Reveal', style: 'destructive', onPress: onReveal },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.shell}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <Text style={styles.eyebrow}>EVERYONE HAS ANSWERED</Text>
          <Text style={styles.heading}>Compare your answers</Text>
          <View style={styles.questionCard}>
            <Text style={styles.questionLabel}>MOST PLAYERS WERE ASKED</Text>
            <Text style={styles.question}>{round.majorityQuestion}</Text>
          </View>

          <AnswerList players={players} round={round} />

          <View style={styles.discussionCard}>
            <Text style={styles.discussionIcon}>✦</Text>
            <View style={styles.discussionCopy}>
              <Text style={styles.discussionTitle}>Now discuss and vote</Text>
              <Text style={styles.discussionText}>
                Who answered a different question? Decide as a group before revealing.
              </Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            title={round.impostorIds.length === 1 ? 'Reveal the liar' : 'Reveal the liars'}
            onPress={confirmReveal}
            variant="danger"
            style={styles.revealButton}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  shell: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: 110 },
  eyebrow: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  heading: {
    color: colors.ink,
    fontSize: 38,
    lineHeight: 43,
    fontWeight: '900',
    letterSpacing: -1.4,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  questionCard: {
    borderRadius: radii.lg,
    backgroundColor: colors.black,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  questionLabel: {
    color: '#A995FF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  question: {
    color: colors.white,
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '900',
    letterSpacing: -0.4,
    marginTop: spacing.sm,
  },
  discussionCard: {
    flexDirection: 'row',
    backgroundColor: colors.accentSoft,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  discussionIcon: {
    width: 34,
    color: colors.accent,
    fontSize: 22,
    fontWeight: '900',
  },
  discussionCopy: { flex: 1 },
  discussionTitle: { color: colors.accentDark, fontSize: 16, fontWeight: '900' },
  discussionText: { color: '#5E4F8D', fontSize: 14, lineHeight: 20, marginTop: 4 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
  },
  revealButton: { minHeight: 62 },
});
