import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, gradients, layout, radii, type } from '../theme';
import type { Player, Round } from '../types';
import { Avatar } from './Avatar';
import { Burst } from './Burst';
import { FadeInView } from './FadeInView';
import { Squircle } from './Squircle';

export type HapticKind = 'selection' | 'success' | 'warning';

export type CheckResult = 'liar' | 'clear';

type AnswerListProps = {
  players: Player[];
  round: Round;
  revealRoles?: boolean;
  // Long-press a row to check a single player before the full reveal.
  // Releasing early aborts without showing anything; results are owned by
  // the parent so they persist and can trigger the auto-reveal.
  checkable?: boolean;
  checkedResults?: Record<string, CheckResult>;
  onCheck?: (playerId: string) => void;
  // Shared spotlight value: while any row is held, the parent dims the
  // rest of the screen with it and the other rows dim themselves.
  holdDim?: Animated.Value;
  liarLabel?: string;
  notLiarLabel?: string;
  onHaptic?: (kind: HapticKind) => void;
  // Staggered entrance offset in ms; omit to render without animation.
  appearFrom?: number;
};

const HOLD_MS = 1100;
// A press shorter than this counts as a tap and plays the discover nudge.
const TAP_MS = 250;

type AnswerRowProps = {
  player: Player;
  round: Round;
  revealRoles: boolean;
  checkable: boolean;
  checked?: CheckResult;
  onCheck?: (playerId: string) => void;
  holdDim?: Animated.Value;
  liarLabel: string;
  notLiarLabel: string;
  onHaptic?: (kind: HapticKind) => void;
};

function AnswerRow({
  player,
  round,
  revealRoles,
  checkable,
  checked,
  onCheck,
  holdDim,
  liarLabel,
  notLiarLabel,
  onHaptic,
}: AnswerRowProps) {
  const isImpostor = round.impostorIds.includes(player.id);
  const hold = useRef(new Animated.Value(0)).current;
  const badgePop = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const bounce = useRef(new Animated.Value(1)).current;
  // Fast oscillator; its output is scaled by the hold progress so the
  // tremble escalates from imperceptible to buzzing.
  const tremble = useRef(new Animated.Value(0)).current;
  const trembleLoop = useRef<Animated.CompositeAnimation | null>(null);
  const [burst, setBurst] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const tickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const burstTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressStartedAt = useRef(0);
  const prevChecked = useRef(checked);

  useEffect(
    () => () => {
      if (tickTimer.current) clearTimeout(tickTimer.current);
      if (burstTimer.current) clearTimeout(burstTimer.current);
      trembleLoop.current?.stop();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const stopDrumroll = () => {
    if (tickTimer.current) {
      clearTimeout(tickTimer.current);
      tickTimer.current = null;
    }
    trembleLoop.current?.stop();
    trembleLoop.current = null;
    tremble.setValue(0);
    setIsHolding(false);
    if (holdDim) {
      Animated.timing(holdDim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  };

  // Haptic ticks that accelerate like a heartbeat as the hold charges.
  const scheduleTick = (elapsed: number) => {
    const progress = Math.min(elapsed / HOLD_MS, 1);
    const interval = 170 - 110 * progress;
    tickTimer.current = setTimeout(() => {
      onHaptic?.('selection');
      scheduleTick(elapsed + interval);
    }, interval);
  };

  // Reveal choreography fires when the parent confirms the check.
  useEffect(() => {
    if (prevChecked.current || !checked) {
      prevChecked.current = checked;
      return;
    }
    prevChecked.current = checked;
    hold.setValue(0);
    Animated.spring(badgePop, {
      toValue: 1,
      friction: 5,
      tension: 160,
      useNativeDriver: true,
    }).start();
    Animated.sequence([
      Animated.timing(flash, { toValue: 1, duration: 110, useNativeDriver: true }),
      Animated.timing(flash, {
        toValue: 0,
        duration: 620,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
    if (checked === 'liar') {
      // Found one — the win moment: particles and a happy bounce.
      setBurst(true);
      burstTimer.current = setTimeout(() => setBurst(false), 900);
      Animated.sequence([
        Animated.timing(bounce, {
          toValue: 1.07,
          duration: 130,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(bounce, {
          toValue: 1,
          friction: 4,
          tension: 140,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Wrong guess — an error headshake, nothing celebratory.
      Animated.sequence(
        [-8, 8, -6, 6, -3, 3, 0].map((offset) =>
          Animated.timing(shake, {
            toValue: offset,
            duration: 45,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ),
      ).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked]);

  const startHold = () => {
    if (!checkable || checked) {
      return;
    }
    pressStartedAt.current = Date.now();
    setIsHolding(true);
    onHaptic?.('selection');
    scheduleTick(0);
    trembleLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(tremble, { toValue: 1, duration: 50, useNativeDriver: true }),
        Animated.timing(tremble, { toValue: -1, duration: 100, useNativeDriver: true }),
        Animated.timing(tremble, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]),
    );
    trembleLoop.current.start();
    if (holdDim) {
      Animated.timing(holdDim, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }).start();
    }
    Animated.timing(hold, {
      toValue: 1,
      duration: HOLD_MS,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      stopDrumroll();
      if (finished) {
        onCheck?.(player.id);
      }
    });
  };

  const cancelHold = () => {
    if (checked) {
      return;
    }
    stopDrumroll();
    Animated.timing(hold, {
      toValue: 0,
      duration: 160,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  // A plain tap jump-starts the charge for a beat so the gesture
  // explains itself.
  const nudge = () => {
    if (!checkable || checked || Date.now() - pressStartedAt.current > TAP_MS) {
      return;
    }
    onHaptic?.('selection');
    Animated.sequence([
      Animated.timing(hold, {
        toValue: 0.18,
        duration: 130,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(hold, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const showLiar = (revealRoles && isImpostor) || checked === 'liar';
  const showCleared = checked === 'clear';

  // Rotational wobble whose amplitude escalates with the hold progress.
  const trembleRotate = Animated.multiply(
    tremble,
    hold.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0.2, 1] }),
  ).interpolate({ inputRange: [-1, 1], outputRange: ['-1.7deg', '1.7deg'] });

  return (
    <Pressable
      accessibilityRole={checkable ? 'button' : undefined}
      accessibilityLabel={checkable ? `Hold to check ${player.name}` : undefined}
      disabled={!checkable || Boolean(checked)}
      onPressIn={startHold}
      onPressOut={cancelHold}
      onPress={nudge}
      // the hold is the gesture: a long press must not open the browser's
      // menu (Android) or end the press (react-native-web ends it on one)
      onLongPress={() => {}}
      delayLongPress={HOLD_MS + 1000}
    >
      <Animated.View
        style={
          holdDim && !isHolding
            ? {
                opacity: holdDim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 0.35],
                }),
              }
            : undefined
        }
      >
        <Animated.View
          style={
            checkable
              ? {
                  transform: [
                    {
                      scale: hold.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.02],
                      }),
                    },
                    { scale: bounce },
                    { translateX: shake },
                    { rotate: trembleRotate },
                  ],
                }
              : undefined
          }
        >
          <Squircle style={[styles.row, showLiar && styles.impostorRow]}>
            <View style={[styles.content, showCleared && styles.clearedContent]}>
              <Avatar
                name={player.name}
                seed={player.id}
                avatarIndex={round.avatarIndexByPlayerId[player.id]}
                size={layout.cover}
              />
              <View style={styles.copy}>
                <View style={styles.nameRow}>
                  <Text style={[styles.name, font(type.s, 500)]}>{player.name}</Text>
                  {showLiar ? (
                    <Animated.Text
                      style={[
                        styles.liarBadge,
                        font(type.xs, 700),
                        checked === 'liar' && { transform: [{ scale: badgePop }] },
                      ]}
                    >
                      {liarLabel}
                    </Animated.Text>
                  ) : null}
                  {showCleared ? (
                    <Animated.Text
                      style={[
                        styles.clearedBadge,
                        font(type.xs, 700),
                        { transform: [{ scale: badgePop }] },
                      ]}
                    >
                      {notLiarLabel}
                    </Animated.Text>
                  ) : null}
                </View>
                <Text style={[styles.answer, font(type.card, 650)]}>
                  {round.answers[player.id] ?? '—'}
                </Text>
              </View>
            </View>

            {checkable && !checked ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.holdSweep,
                  {
                    transform: [{ scaleX: hold }],
                    opacity: hold.interpolate({
                      inputRange: [0, 0.08, 1],
                      outputRange: [0, 1, 1],
                    }),
                  },
                ]}
              />
            ) : null}
            {checked ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.flashOverlay,
                  checked === 'liar' ? styles.flashLiar : styles.flashClear,
                  { opacity: flash },
                ]}
              />
            ) : null}
            {burst ? <Burst colors={gradients.reveal} count={18} radius={110} /> : null}
          </Squircle>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

export function AnswerList({
  players,
  round,
  revealRoles = false,
  checkable = false,
  checkedResults,
  onCheck,
  holdDim,
  liarLabel = 'LIAR',
  notLiarLabel = 'NOT THE LIAR',
  onHaptic,
  appearFrom,
}: AnswerListProps) {
  return (
    <View style={styles.list}>
      {players.map((player, index) => {
        const row = (
          <AnswerRow
            key={player.id}
            player={player}
            round={round}
            revealRoles={revealRoles}
            checkable={checkable}
            checked={checkedResults?.[player.id]}
            onCheck={onCheck}
            holdDim={holdDim}
            liarLabel={liarLabel}
            notLiarLabel={notLiarLabel}
            onHaptic={onHaptic}
          />
        );
        if (appearFrom === undefined) {
          return row;
        }
        return (
          <FadeInView key={player.id} delay={appearFrom + index * 45}>
            {row}
          </FadeInView>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // Fallboard's flat surfaces: lane-grey cards on the black page.
  list: {
    gap: layout.gap,
  },
  row: {
    minHeight: 68,
    borderRadius: layout.rCard,
    backgroundColor: colors.lane,
    overflow: 'hidden',
  },
  impostorRow: {
    backgroundColor: '#2B0F15',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  clearedContent: {
    opacity: 0.55,
  },
  copy: {
    flex: 1,
    paddingLeft: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    color: colors.t2,
  },
  liarBadge: {
    color: colors.white,
    backgroundColor: colors.danger,
    borderRadius: radii.pill,
    overflow: 'hidden',
    letterSpacing: 0.8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  clearedBadge: {
    color: colors.t2,
    backgroundColor: colors.fill,
    borderRadius: radii.pill,
    overflow: 'hidden',
    letterSpacing: 0.8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  answer: {
    color: colors.t1,
    lineHeight: 23,
    marginTop: 2,
  },
  holdSweep: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.fill,
    transformOrigin: 'left',
  },
  flashOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  flashLiar: {
    backgroundColor: 'rgba(240, 71, 90, 0.55)',
  },
  flashClear: {
    backgroundColor: 'rgba(12, 12, 14, 0.55)',
  },
});
