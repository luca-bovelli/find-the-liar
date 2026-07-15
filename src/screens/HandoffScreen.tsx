import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, radii, shadows, spacing } from '../theme';
import type { Player } from '../types';

type HandoffScreenProps = {
  player: Player;
  currentIndex: number;
  totalPlayers: number;
  onReady: () => void;
};

export function HandoffScreen({
  player,
  currentIndex,
  totalPlayers,
  onReady,
}: HandoffScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.shell}>
        <View style={styles.progressRow}>
          <Text style={styles.progressLabel}>PRIVATE ANSWER</Text>
          <Text style={styles.progressCount}>
            {currentIndex + 1} / {totalPlayers}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentIndex + 1) / totalPlayers) * 100}%` },
            ]}
          />
        </View>

        <View style={styles.center}>
          <View style={styles.card}>
            <PlayerAvatar name={player.name} seed={player.id} size={90} />
            <Text style={styles.passLabel}>Pass the phone to</Text>
            <Text style={styles.playerName}>{player.name}</Text>
            <View style={styles.privacyPill}>
              <Text style={styles.privacyIcon}>◉</Text>
              <Text style={styles.privacyText}>Keep the screen hidden</Text>
            </View>
          </View>
        </View>

        <PrimaryButton title={`I’m ${player.name}`} onPress={onReady} style={styles.button} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  shell: { flex: 1, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressLabel: { color: colors.accent, fontSize: 12, fontWeight: '900', letterSpacing: 1.2 },
  progressCount: { color: colors.inkMuted, fontSize: 13, fontWeight: '800' },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.surfaceMuted,
    marginTop: 10,
    overflow: 'hidden',
  },
  progressFill: { height: 5, borderRadius: 3, backgroundColor: colors.accent },
  center: { flex: 1, justifyContent: 'center', paddingVertical: spacing.lg },
  card: {
    minHeight: 380,
    borderRadius: 32,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    ...shadows.card,
  },
  passLabel: { color: colors.inkMuted, fontSize: 17, fontWeight: '700', marginTop: spacing.lg },
  playerName: {
    color: colors.ink,
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: -1.3,
    marginTop: 4,
    textAlign: 'center',
  },
  privacyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginTop: spacing.xl,
  },
  privacyIcon: { color: colors.inkMuted, fontSize: 11 },
  privacyText: { color: colors.inkMuted, fontSize: 13, fontWeight: '700' },
  button: { minHeight: 64 },
});
