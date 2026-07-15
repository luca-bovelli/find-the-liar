import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors, radii, shadows, spacing } from '../theme';
import type { AnswerType, Player } from '../types';

type AnswerScreenProps = {
  player: Player;
  question: string;
  answerType: AnswerType;
  placeholder: string;
  onSubmit: (answer: string) => void;
};

export function AnswerScreen({
  player,
  question,
  answerType,
  placeholder,
  onSubmit,
}: AnswerScreenProps) {
  const [answer, setAnswer] = useState('');
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    const timeout = setTimeout(() => inputRef.current?.focus(), 350);
    return () => clearTimeout(timeout);
  }, []);

  const numberLike = answerType === 'number' || answerType === 'rating';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View>
            <Text style={styles.privateLabel}>ONLY {player.name.toUpperCase()} SHOULD SEE THIS</Text>
            <View style={styles.questionCard}>
              <View style={styles.questionMark}>
                <Text style={styles.questionMarkText}>?</Text>
              </View>
              <Text style={styles.question}>{question}</Text>
            </View>

            <Text style={styles.answerLabel}>Your honest answer</Text>
            <TextInput
              ref={inputRef}
              accessibilityLabel="Your answer"
              autoCapitalize="sentences"
              autoCorrect
              blurOnSubmit={false}
              keyboardType={numberLike ? 'numbers-and-punctuation' : 'default'}
              maxLength={80}
              multiline={!numberLike}
              onChangeText={setAnswer}
              onSubmitEditing={() => {
                if (answer.trim() && numberLike) {
                  onSubmit(answer);
                }
              }}
              placeholder={placeholder}
              placeholderTextColor="#A29CAA"
              returnKeyType={numberLike ? 'done' : 'default'}
              style={[styles.input, !numberLike && styles.multilineInput]}
              textAlignVertical="top"
              value={answer}
            />
            <Text style={styles.helper}>
              Answer truthfully. You don’t know which question everyone else received.
            </Text>
          </View>

          <PrimaryButton
            title="Lock in answer"
            disabled={!answer.trim()}
            onPress={() => onSubmit(answer)}
            style={styles.button}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  keyboardView: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  privateLabel: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.1,
    textAlign: 'center',
  },
  questionCard: {
    minHeight: 250,
    borderRadius: 30,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    marginTop: spacing.md,
    ...shadows.card,
  },
  questionMark: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  questionMarkText: { color: colors.white, fontSize: 28, fontWeight: '900' },
  question: {
    color: colors.white,
    fontSize: 28,
    lineHeight: 35,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.7,
  },
  answerLabel: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '900',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  input: {
    minHeight: 62,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    color: colors.ink,
    borderWidth: 2,
    borderColor: colors.accentSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 17,
    fontSize: 18,
    fontWeight: '700',
  },
  multilineInput: { minHeight: 96 },
  helper: { color: colors.inkMuted, fontSize: 13, lineHeight: 19, marginTop: spacing.sm },
  button: { minHeight: 62, marginTop: spacing.lg },
});
