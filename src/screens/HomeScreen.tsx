import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '../components/Avatar';
import { EdgeGlass } from '../components/EdgeGlass';
import { FadeInView } from '../components/FadeInView';
import { ListGroup, ListRow } from '../components/ListGroup';
import { Logo } from '../components/Logo';
import { PressableScale } from '../components/PressableScale';
import { PrimaryButton } from '../components/PrimaryButton';
import type { UIStrings } from '../i18n';
import { colors, font, gradients, radii, spacing, webInputReset } from '../theme';
import type { Player } from '../types';
import { VariableBlurContainer } from '../../modules/variable-blur';

type HomeScreenProps = {
  players: Player[];
  avatarAssignment: Record<string, number>;
  strings: UIStrings;
  validationError: string | null;
  onChangePlayerName: (playerId: string, name: string) => void;
  onAddPlayer: () => void;
  onRemovePlayer: (playerId: string) => void;
  onOpenSettings: () => void;
  onStartRound: () => void;
};

export function HomeScreen({
  players,
  avatarAssignment,
  strings,
  validationError,
  onChangePlayerName,
  onAddPlayer,
  onRemovePlayer,
  onOpenSettings,
  onStartRound,
}: HomeScreenProps) {
  const normalizedNames = players.map((player) => player.name.trim().toLowerCase());
  const [footerHeight, setFooterHeight] = useState(110);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.shell}>
          <VariableBlurContainer
            style={styles.shell}
            topHeight={88}
            bottomHeight={footerHeight + 44}
          >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: footerHeight + 60 },
            ]}
          >
            <View style={styles.hero}>
              <Logo width={232} plateGradient={gradients.cta} />
            </View>

            <ListGroup>
              {players.map((player, index) => {
                const normalized = normalizedNames[index];
                const isDuplicate =
                  Boolean(normalized) && normalizedNames.indexOf(normalized) !== index;
                const isInvalid = !normalized || isDuplicate;
                return (
                  <FadeInView key={player.id} delay={Math.min(index * 40, 240)}>
                    <ListRow minHeight={58}>
                      <Avatar
                        name={player.name}
                        seed={player.id}
                        avatarIndex={avatarAssignment[player.id]}
                        size={38}
                      />
                      <TextInput
                        accessibilityLabel={`Player ${index + 1} name`}
                        autoCapitalize="words"
                        autoCorrect={false}
                        maxLength={24}
                        onChangeText={(name) => onChangePlayerName(player.id, name)}
                        placeholder={strings.playerPlaceholder(index + 1)}
                        placeholderTextColor={colors.inkFaint}
                        returnKeyType="done"
                        selectTextOnFocus={player.name.startsWith('Player ')}
                        style={[
                          styles.playerInput,
                          isInvalid && styles.invalidInput,
                          font(16, 500),
                        ]}
                        value={player.name}
                      />
                      <PressableScale
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${player.name || `player ${index + 1}`}`}
                        disabled={players.length <= 1}
                        hitSlop={10}
                        onPress={() => onRemovePlayer(player.id)}
                        scaleTo={0.85}
                        style={players.length <= 1 ? styles.disabledRemove : undefined}
                      >
                        <Ionicons name="remove-circle" size={22} color={colors.inkFaint} />
                      </PressableScale>
                    </ListRow>
                  </FadeInView>
                );
              })}

              {players.length < 20 ? (
                <ListRow onPress={onAddPlayer} accessibilityLabel={strings.addPlayer}>
                  <Ionicons
                    name="add-circle-outline"
                    size={22}
                    color={colors.accent}
                    style={styles.addIcon}
                  />
                  <Text style={[styles.addLabel, font(16, 500)]}>{strings.addPlayer}</Text>
                </ListRow>
              ) : null}
            </ListGroup>
          </ScrollView>
          </VariableBlurContainer>

          <View
            style={styles.footer}
            onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
          >
            <EdgeGlass edge="bottom" extension={44} />
            <View style={styles.footerInner}>
              {validationError ? (
                <Text style={[styles.error, font(13, 500)]}>{validationError}</Text>
              ) : null}
              <PrimaryButton
                title={strings.start}
                disabled={Boolean(validationError)}
                onPress={onStartRound}
                style={styles.startButton}
                accessibilityHint="Begins private question answering"
              />
            </View>
          </View>

          <View style={styles.topBar}>
            <EdgeGlass edge="top" extension={32} />
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              hitSlop={12}
              onPress={onOpenSettings}
              scaleTo={0.88}
              style={styles.iconButton}
            >
              <Ionicons name="settings-outline" size={20} color={colors.ink} />
            </PressableScale>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  keyboardView: {
    flex: 1,
  },
  shell: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    minHeight: 56,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    // Clears the top bar plus its glass extension so nothing sits under
    // the blur at rest.
    paddingTop: 96,
  },
  hero: {
    alignItems: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  playerInput: {
    flex: 1,
    color: colors.ink,
    paddingHorizontal: 12,
    paddingVertical: 12,
    ...webInputReset,
  },
  invalidInput: {
    color: colors.danger,
  },
  disabledRemove: {
    opacity: 0.3,
  },
  addIcon: {
    marginRight: 10,
  },
  addLabel: {
    color: colors.accent,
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
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  error: {
    color: colors.danger,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  startButton: {
    minHeight: 62,
  },
});
