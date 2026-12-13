import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Avatar } from '../components/Avatar';
import { Button, RoundButton } from '../components/Button';
import { FadeInView } from '../components/FadeInView';
import { Glass } from '../components/Glass';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { Page } from '../components/Page';
import { CoverTile, Row, Section } from '../components/Rows';
import type { UIStrings } from '../i18n';
import { colors, font, gradients, layout, opacity, type, webInputReset } from '../theme';
import type { Player } from '../types';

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

  return (
    <Page
      keyboardAvoiding
      keyboardShouldPersistTaps="handled"
      header={
        <View style={styles.hero}>
          <Logo width={232} plateGradient={gradients.cta} />
        </View>
      }
      right={
        <RoundButton icon="settings" label={strings.settingsTitle} onPress={onOpenSettings} />
      }
      bottom={
        <>
          {validationError ? (
            <Glass read style={styles.chip}>
              <View style={styles.chipDot} />
              <Text style={[styles.chipText, font(type.s, 500)]}>{validationError}</Text>
            </Glass>
          ) : null}
          <Button
            title={strings.start}
            icon="play"
            variant="main"
            large
            disabled={Boolean(validationError)}
            onPress={onStartRound}
            style={styles.start}
            accessibilityHint="Begins private question answering"
          />
        </>
      }
    >
      <Section title={strings.players} inset="cover">
        {players.map((player, index) => {
          const normalized = normalizedNames[index];
          const isDuplicate =
            Boolean(normalized) && normalizedNames.indexOf(normalized) !== index;
          const isInvalid = !normalized || isDuplicate;
          const name = player.name || strings.playerPlaceholder(index + 1);
          return (
            <FadeInView key={player.id} delay={Math.min(index * 40, 240)}>
              <Row
                cover={
                  <Avatar
                    name={player.name}
                    seed={player.id}
                    avatarIndex={avatarAssignment[player.id]}
                    size={layout.cover}
                  />
                }
                aside={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={strings.removePlayer(name)}
                    disabled={players.length <= 1}
                    hitSlop={12}
                    onPress={() => onRemovePlayer(player.id)}
                    style={({ pressed }) => [styles.remove, pressed && styles.removePressed]}
                  >
                    <Icon
                      name="close"
                      size={16}
                      opacity={players.length <= 1 ? opacity.faint : opacity.inactive}
                    />
                  </Pressable>
                }
              >
                <TextInput
                  accessibilityLabel={`Player ${index + 1} name`}
                  autoCapitalize="words"
                  autoCorrect={false}
                  maxLength={24}
                  onChangeText={(text) => onChangePlayerName(player.id, text)}
                  placeholder={strings.playerPlaceholder(index + 1)}
                  placeholderTextColor={colors.t2}
                  returnKeyType="done"
                  selectTextOnFocus={player.name.startsWith('Player ')}
                  style={[
                    styles.nameInput,
                    font(type.field, 600),
                    isInvalid && styles.invalid,
                  ]}
                  value={player.name}
                />
              </Row>
            </FadeInView>
          );
        })}
        {players.length < 20 ? (
          <Row
            title={strings.addPlayer}
            onPress={onAddPlayer}
            cover={
              <CoverTile>
                <Icon name="plus" />
              </CoverTile>
            }
          />
        ) : null}
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    paddingBottom: 32,
  },
  nameInput: {
    color: colors.t1,
    paddingVertical: 10,
    paddingHorizontal: 0,
    ...webInputReset,
  },
  invalid: {
    color: colors.danger,
  },
  remove: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePressed: {
    backgroundColor: colors.fill,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.gap,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 22,
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
  },
  chipText: {
    color: colors.t1,
  },
  start: {
    minWidth: 180,
  },
});
