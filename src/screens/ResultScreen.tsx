import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnswerList } from '../components/AnswerList';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, radii, spacing } from '../theme';
import type { Player, Round } from '../types';

type ResultScreenProps = {
  players: Player[];
  round: Round;
  onNextRound: () => void;
  onBackToPlayers: () => void;
};

export function ResultScreen({
  players,
  round,
  onNextRound,
  onBackToPlayers,
}: ResultScreenProps) {
  const impostors = round.impostorIds
    .map((id) => players.find((player) => player.id === id))
    .filter((player): player is Player => Boolean(player));
  const plural = impostors.length !== 1;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.shell}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <Text style={styles.eyebrow}>{plural ? 'THE LIARS WERE' : 'THE LIAR WAS'}</Text>
          <View style={styles.impostorCard}>
            <View style={styles.avatarStack}>
              {impostors.map((player, index) => (
                <View
                  key={player.id}
                  style={[styles.stackedAvatar, { marginLeft: index === 0 ? 0 : -16 }]}
                >
                  <PlayerAvatar
                    name={player.name}
                    seed={player.id}
                    size={72}
                    highlighted
                  />
                </View>
              ))}
            </View>
            <Text style={styles.impostorNames}>
              {impostors.map((player) => player.name).join(' & ')}
            </Text>
            <Text style={styles.impostorSubtext}>
              {plural ? 'They received another question.' : 'They received another question.'}
            </Text>
          </View>

          <View style={styles.questionsGrid}>
            <View style={styles.questionCard}>
              <Text style={styles.majorityLabel}>MOST PLAYERS</Text>
              <Text style={styles.question}>{round.majorityQuestion}</Text>
            </View>
            <View style={[styles.questionCard, styles.alternateCard]}>
              <Text style={styles.alternateLabel}>{plural ? 'THE LIARS' : 'THE LIAR'}</Text>
              <Text style={styles.question}>{round.alternateQuestion}</Text>
            </View>
          </View>

          <Text style={styles.answersTitle}>All answers</Text>
          <AnswerList players={players} round={round} revealRoles />
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton title="Next round" onPress={onNextRound} style={styles.primaryAction} />
          <PrimaryButton
            title="Back to players"
            onPress={onBackToPlayers}
            variant="secondary"
            style={styles.secondaryAction}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  shell: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: 170 },
  eyebrow: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.4,
    textAlign: 'center',
  },
  impostorCard: { alignItems: 'center', paddingVertical: spacing.lg },
  avatarStack: { flexDirection: 'row', justifyContent: 'center' },
  stackedAvatar: {
    borderWidth: 4,
    borderColor: colors.background,
    borderRadius: 40,
  },
  impostorNames: {
    color: colors.ink,
    fontSize: 38,
    lineHeight: 44,
    fontWeight: '900',
    letterSpacing: -1.2,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  impostorSubtext: { color: colors.inkMuted, fontSize: 15, marginTop: 4 },
  questionsGrid: { gap: spacing.sm },
  questionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderLeftWidth: 5,
    borderLeftColor: colors.accent,
  },
  alternateCard: { borderLeftColor: colors.danger, backgroundColor: colors.dangerSoft },
  majorityLabel: { color: colors.accent, fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  alternateLabel: { color: colors.danger, fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  question: { color: colors.ink, fontSize: 18, lineHeight: 24, fontWeight: '800', marginTop: 7 },
  answersTitle: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
    gap: spacing.sm,
  },
  primaryAction: { minHeight: 60 },
  secondaryAction: { minHeight: 52 },
});
