import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { PrimaryButton } from '../components/PrimaryButton';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors, radii, shadows, spacing } from '../theme';
import type { Player } from '../types';

type HomeScreenProps = {
  players: Player[];
  validationError: string | null;
  onChangePlayerName: (playerId: string, name: string) => void;
  onAddPlayer: () => void;
  onRemovePlayer: (playerId: string) => void;
  onOpenSettings: () => void;
  onStartRound: () => void;
};

export function HomeScreen({
  players,
  validationError,
  onChangePlayerName,
  onAddPlayer,
  onRemovePlayer,
  onOpenSettings,
  onStartRound,
}: HomeScreenProps) {
  const normalizedNames = players.map((player) => player.name.trim().toLowerCase());

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.shell}>
          <ScreenHeader
            title="Find the Liar"
            rightAction={{
              label: 'Open settings',
              symbol: '⚙︎',
              onPress: onOpenSettings,
            }}
          />

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.intro}>
              <Text style={styles.eyebrow}>WHO’S PLAYING?</Text>
              <Text style={styles.heading}>Your group</Text>
              <Text style={styles.description}>
                Add everyone, then pass one phone around.
              </Text>
            </View>

            <View style={styles.playerList}>
              {players.map((player, index) => {
                const normalized = normalizedNames[index];
                const isDuplicate =
                  Boolean(normalized) && normalizedNames.indexOf(normalized) !== index;
                const isInvalid = !normalized || isDuplicate;
                return (
                  <View key={player.id} style={[styles.playerRow, isInvalid && styles.invalidRow]}>
                    <PlayerAvatar name={player.name} seed={player.id} />
                    <TextInput
                      accessibilityLabel={`Player ${index + 1} name`}
                      autoCapitalize="words"
                      autoCorrect={false}
                      maxLength={24}
                      onChangeText={(name) => onChangePlayerName(player.id, name)}
                      placeholder={`Player ${index + 1}`}
                      placeholderTextColor={colors.inkMuted}
                      returnKeyType="done"
                      selectTextOnFocus={player.name.startsWith('Player ')}
                      style={styles.playerInput}
                      value={player.name}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${player.name || `player ${index + 1}`}`}
                      disabled={players.length <= 1}
                      hitSlop={10}
                      onPress={() => onRemovePlayer(player.id)}
                      style={({ pressed }) => [
                        styles.removeButton,
                        pressed && styles.pressed,
                        players.length <= 1 && styles.disabledRemove,
                      ]}
                    >
                      <Text style={styles.removeIcon}>−</Text>
                    </Pressable>
                  </View>
                );
              })}

              {players.length < 20 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={onAddPlayer}
                  style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
                >
                  <View style={styles.addIconCircle}>
                    <Text style={styles.addIcon}>+</Text>
                  </View>
                  <Text style={styles.addLabel}>Add player</Text>
                </Pressable>
              ) : null}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            {validationError ? <Text style={styles.error}>{validationError}</Text> : null}
            <PrimaryButton
              title="Start round"
              disabled={Boolean(validationError)}
              onPress={onStartRound}
              style={styles.startButton}
              accessibilityHint="Begins private question answering"
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  shell: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  scrollContent: {
    paddingBottom: spacing.lg,
  },
  intro: {
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  heading: {
    color: colors.ink,
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: -1.5,
    marginTop: 6,
  },
  description: {
    color: colors.inkMuted,
    fontSize: 16,
    lineHeight: 23,
    marginTop: spacing.xs,
  },
  playerList: {
    gap: spacing.sm,
  },
  playerRow: {
    minHeight: 68,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.surface,
    ...shadows.card,
  },
  invalidRow: {
    borderColor: colors.danger,
  },
  playerInput: {
    flex: 1,
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  removeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeIcon: {
    color: colors.inkMuted,
    fontSize: 26,
    fontWeight: '500',
    lineHeight: 28,
  },
  disabledRemove: {
    opacity: 0.28,
  },
  addButton: {
    minHeight: 64,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CFC8DC',
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 2,
  },
  addIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addIcon: {
    color: colors.accent,
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 24,
  },
  addLabel: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '800',
  },
  footer: {
    paddingTop: spacing.md,
    backgroundColor: colors.background,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  startButton: {
    minHeight: 64,
  },
  pressed: {
    opacity: 0.66,
    transform: [{ scale: 0.98 }],
  },
});
