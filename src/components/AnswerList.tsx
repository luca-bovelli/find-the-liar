import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../theme';
import type { Player, Round } from '../types';
import { PlayerAvatar } from './PlayerAvatar';

type AnswerListProps = {
  players: Player[];
  round: Round;
  revealRoles?: boolean;
};

export function AnswerList({ players, round, revealRoles = false }: AnswerListProps) {
  return (
    <View style={styles.list}>
      {players.map((player) => {
        const isImpostor = round.impostorIds.includes(player.id);
        return (
          <View
            key={player.id}
            style={[styles.row, revealRoles && isImpostor && styles.impostorRow]}
          >
            <PlayerAvatar
              name={player.name}
              seed={player.id}
              size={42}
              highlighted={revealRoles && isImpostor}
            />
            <View style={styles.copy}>
              <View style={styles.nameRow}>
                <Text style={styles.name}>{player.name}</Text>
                {revealRoles && isImpostor ? (
                  <Text style={styles.liarBadge}>LIAR</Text>
                ) : null}
              </View>
              <Text style={styles.answer}>{round.answers[player.id] ?? '—'}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  row: {
    minHeight: 72,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  impostorRow: {
    backgroundColor: colors.dangerSoft,
    borderColor: '#F1A8B5',
  },
  copy: { flex: 1, paddingLeft: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: colors.inkMuted, fontSize: 12, fontWeight: '800' },
  liarBadge: {
    color: colors.danger,
    backgroundColor: colors.white,
    borderRadius: radii.pill,
    overflow: 'hidden',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  answer: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
    marginTop: 2,
  },
});
