import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { avatarImages } from '../avatars';
import { RoundButton } from '../components/Button';
import { FlipCard } from '../components/FlipCard';
import { GradientCard } from '../components/GradientCard';
import { Icon } from '../components/Icon';
import { PressableScale } from '../components/PressableScale';
import { colors, dimmedCardColor, font, gradients, layout, type } from '../theme';
import type { Player } from '../types';

type PlayScreenProps = {
  player: Player;
  avatarIndex: number;
  currentIndex: number;
  totalPlayers: number;
  question: string;
  placeholder: string;
  flipHint: string;
  flipped: boolean;
  onFlip: () => void;
  onSubmit: (answer: string) => void;
  onQuit: () => void;
};

export function PlayScreen({
  player,
  avatarIndex,
  currentIndex,
  totalPlayers,
  question,
  placeholder,
  flipHint,
  flipped,
  onFlip,
  onSubmit,
  onQuit,
}: PlayScreenProps) {
  const [answer, setAnswer] = useState('');
  const [inputHeight, setInputHeight] = useState(0);
  const inputRef = useRef<TextInput>(null);
  const gradient = gradients.presets[avatarIndex % gradients.presets.length];
  const tilt = currentIndex % 2 === 0 ? -2 : 2;
  const canSubmit = Boolean(answer.trim());
  // The card back is the gradient under the dim overlay; the arrow matches
  // the bottom gradient stop as it actually appears there.
  const arrowColor = dimmedCardColor(gradient[1]);

  // Each player's card zooms in with a little overshoot (the screen
  // remounts per player, so this runs once per card).
  const entrance = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const animation = Animated.spring(entrance, {
      toValue: 1,
      friction: 5,
      tension: 70,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The submit button rides up with the keyboard so it never gets covered.
  // The static anchor View is measured (it never moves), and the visible
  // button inside it is translated by however much the keyboard overlaps.
  const submitAnchorRef = useRef<View>(null);
  const submitLift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (event) => {
      const keyboardTop = event.endCoordinates.screenY;
      // Give a possible window resize a beat to settle before measuring.
      setTimeout(() => {
        submitAnchorRef.current?.measureInWindow((x, y, width, height) => {
          const overlap = y + height + 10 - keyboardTop;
          if (overlap > 0) {
            Animated.spring(submitLift, {
              toValue: -overlap,
              friction: 7,
              tension: 60,
              useNativeDriver: true,
            }).start();
          }
        });
      }, 80);
    });
    const hide = Keyboard.addListener(hideEvent, () => {
      Animated.spring(submitLift, {
        toValue: 0,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }).start();
    });
    return () => {
      show.remove();
      hide.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.shell}>
          <View style={styles.topRow}>
            <RoundButton icon="close" label="Leave this round" onPress={onQuit} />
          </View>

          <View style={styles.cardArea}>
            <Animated.View
              style={[
                styles.cardWrap,
                {
                  opacity: entrance.interpolate({
                    inputRange: [0.5, 0.9],
                    outputRange: [0, 1],
                    extrapolate: 'clamp',
                  }),
                  transform: [{ scale: entrance }],
                },
              ]}
            >
              <FlipCard
                flipped={flipped}
                onPressFront={onFlip}
                onFlipComplete={() => inputRef.current?.focus()}
                tilt={tilt}
                style={styles.card}
                accessibilityLabel={`Flip to see the question for ${player.name}`}
                front={
                  <GradientCard gradient={gradient} pattern outlined style={styles.face}>
                    <View style={styles.frontContent}>
                      <Image
                        source={avatarImages[avatarIndex % avatarImages.length]}
                        style={styles.frontAvatar}
                        resizeMode="cover"
                        accessibilityIgnoresInvertColors
                      />
                      <LinearGradient
                        colors={['transparent', 'rgba(0, 0, 0, 0.72)']}
                        style={styles.nameFade}
                        pointerEvents="none"
                      />
                      <Text style={[styles.flipHint, font(type.s, 500)]}>{flipHint}</Text>
                      <Text style={[styles.frontName, font(34, 700)]} numberOfLines={1}>
                        {player.name}
                      </Text>
                    </View>
                  </GradientCard>
                }
                back={
                  <GradientCard gradient={gradient} pattern dimmed outlined style={styles.face}>
                    <View style={styles.backContent}>
                      <Text style={[styles.question, font(18, 600)]}>{question}</Text>
                      <View style={styles.inputWrap}>
                        <TextInput
                          ref={inputRef}
                          accessibilityLabel="Your answer"
                          autoCapitalize="sentences"
                          autoCorrect
                          maxLength={80}
                          multiline
                          returnKeyType="done"
                          submitBehavior="blurAndSubmit"
                          onChangeText={(text) => setAnswer(text.replace(/\n+/g, ' '))}
                          onKeyPress={(event) => {
                            // RN Web inserts a newline before submitBehavior
                            // applies; closing the keyboard is what we want.
                            if (event.nativeEvent.key === 'Enter') {
                              inputRef.current?.blur();
                            }
                          }}
                          onContentSizeChange={(event) =>
                            setInputHeight(event.nativeEvent.contentSize.height)
                          }
                          placeholder={placeholder}
                          placeholderTextColor="rgba(255, 255, 255, 0.45)"
                          style={[
                            styles.input,
                            font(28, 600),
                            { height: Math.min(Math.max(inputHeight, 44), 240) },
                          ]}
                          value={answer}
                        />
                      </View>
                      <View ref={submitAnchorRef} style={styles.submitAnchor}>
                        <Animated.View style={{ transform: [{ translateY: submitLift }] }}>
                          <PressableScale
                            accessibilityRole="button"
                            accessibilityLabel="Lock in answer"
                            disabled={!canSubmit}
                            onPress={() => onSubmit(answer)}
                            style={[styles.submitButton, !canSubmit && styles.submitDisabled]}
                          >
                            <Icon name="arrowUp" size={24} color={arrowColor} />
                          </PressableScale>
                        </Animated.View>
                      </View>
                    </View>
                  </GradientCard>
                }
              />
            </Animated.View>
          </View>

          <View style={styles.bottomRow}>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${((currentIndex + 1) / totalPlayers) * 100}%` },
                ]}
              />
            </View>
            <Text style={[styles.progressCount, font(type.m, 500)]}>
              {currentIndex + 1} / {totalPlayers}
            </Text>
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
  // The close button floats 16 px from the corner, as every page's controls do.
  shell: {
    flex: 1,
    paddingHorizontal: layout.edge,
    paddingTop: layout.edge,
    paddingBottom: layout.edge,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardArea: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: layout.edge,
    paddingBottom: 24,
  },
  cardWrap: {
    flex: 1,
    maxHeight: 440,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  card: {
    flex: 1,
    minHeight: 280,
  },
  face: {
    flex: 1,
  },
  frontContent: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  frontAvatar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    aspectRatio: 4 / 3,
  },
  nameFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 150,
  },
  flipHint: {
    color: 'rgba(255, 255, 255, 0.65)',
    position: 'absolute',
    top: layout.edge,
    alignSelf: 'center',
  },
  frontName: {
    color: colors.white,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: layout.edge,
  },
  backContent: {
    flex: 1,
  },
  question: {
    color: 'rgba(255, 255, 255, 0.92)',
    lineHeight: 24,
    textAlign: 'center',
    paddingTop: layout.edge,
    paddingHorizontal: 24,
  },
  inputWrap: {
    // Centers the auto-growing input in the space between the question
    // and the submit button.
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 56,
  },
  input: {
    color: colors.white,
    textAlign: 'center',
    paddingHorizontal: 24,
    paddingVertical: 0,
    // Removes the browser focus ring on web (its default outline-style
    // "auto" draws a ring even at width 0); ignored on native.
    outlineWidth: 0,
    outlineStyle: 'solid',
  },
  submitAnchor: {
    position: 'absolute',
    right: layout.edge,
    bottom: layout.edge,
  },
  submitButton: {
    width: layout.play,
    height: layout.play,
    borderRadius: layout.play / 2,
    backgroundColor: colors.t1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitDisabled: {
    opacity: 0.55,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.edge,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.grid2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.t1,
  },
  progressCount: {
    color: colors.t2,
    fontVariant: ['tabular-nums'],
  },
});
