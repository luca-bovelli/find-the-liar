import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppDialog, type DialogConfig } from '../components/AppDialog';
import { FadeInView } from '../components/FadeInView';
import { FloatingHeader } from '../components/FloatingHeader';
import { ListGroup, ListRow } from '../components/ListGroup';
import { PressableScale } from '../components/PressableScale';
import {
  QuestionEditorModal,
  type QuestionDraft,
} from '../components/QuestionEditorModal';
import type { UIStrings } from '../i18n';
import { colors, font, radii, spacing, webInputReset } from '../theme';
import type { Category, Language, QuestionPair } from '../types';
import { VariableBlurContainer } from '../../modules/variable-blur';

type PackEditorScreenProps = {
  category: Category;
  pairs: QuestionPair[];
  strings: UIStrings;
  language: Language;
  onBack: () => void;
  onUpdatePack: (id: string, changes: { name?: string; emoji?: string }) => void;
  onShare: (categoryId: string) => void;
  onSaveQuestion: (draft: QuestionDraft) => void;
  onDeleteQuestion: (pairId: string) => void;
};

type EditorState = { pair: QuestionPair | null } | null;

export function PackEditorScreen({
  category,
  pairs,
  strings,
  language,
  onBack,
  onUpdatePack,
  onShare,
  onSaveQuestion,
  onDeleteQuestion,
}: PackEditorScreenProps) {
  const [editor, setEditor] = useState<EditorState>(null);
  const [dialog, setDialog] = useState<DialogConfig | null>(null);
  const [headerHeight, setHeaderHeight] = useState(64);

  const confirmDeleteQuestion = (pairId: string) => {
    setDialog({
      title: strings.deleteQuestionTitle,
      actions: [
        { label: strings.cancel, variant: 'ghost' },
        {
          label: strings.deleteAction,
          variant: 'reveal',
          onPress: () => onDeleteQuestion(pairId),
        },
      ],
    });
  };

  return (
    <View style={styles.shell}>
      <VariableBlurContainer style={styles.shell} topHeight={headerHeight + 44}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: headerHeight + 48 }]}
        keyboardShouldPersistTaps="handled"
      >
        <FadeInView delay={0}>
          <ListGroup>
            <ListRow
              onPress={() => setEditor({ pair: null })}
              accessibilityLabel={strings.addQuestion}
            >
              <Ionicons
                name="add-circle-outline"
                size={22}
                color={colors.accent}
                style={styles.editIcon}
              />
              <Text style={[styles.tintedText, font(16, 500)]}>
                {strings.addQuestion}
              </Text>
            </ListRow>
            {pairs.map((pair) => {
              const localized = pair.translations?.[language]?.questions ?? pair.questions;
              return (
                <ListRow
                  key={pair.id}
                  onPress={() => setEditor({ pair })}
                  accessory="chevron"
                  minHeight={62}
                >
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel="Delete question"
                    hitSlop={8}
                    onPress={() => confirmDeleteQuestion(pair.id)}
                    scaleTo={0.85}
                    style={styles.editIcon}
                  >
                    <Ionicons name="remove-circle" size={22} color={colors.danger} />
                  </PressableScale>
                  <View style={styles.questionCopy}>
                    <Text style={[styles.questionText, font(15, 400)]} numberOfLines={2}>
                      {localized[0]}
                    </Text>
                    <View style={styles.metaRow}>
                      <Text style={[styles.metaChip, font(11, 500)]}>
                        {strings.questionTypeLabels[pair.answerType]}
                      </Text>
                      <Text style={[styles.metaChip, font(11, 500)]}>EN</Text>
                      {pair.translations?.de ? (
                        <Text style={[styles.metaChip, font(11, 500)]}>DE</Text>
                      ) : null}
                    </View>
                  </View>
                </ListRow>
              );
            })}
          </ListGroup>
        </FadeInView>
      </ScrollView>
      </VariableBlurContainer>

      <FloatingHeader onHeight={setHeaderHeight}>
      <View style={styles.header}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={12}
          onPress={onBack}
          scaleTo={0.88}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={26} color={colors.accent} />
        </PressableScale>
        <TextInput
          accessibilityLabel="Pack emoji"
          maxLength={4}
          onChangeText={(emoji) => onUpdatePack(category.id, { emoji })}
          style={[styles.emojiInput, { fontSize: 20 }]}
          value={category.emoji}
        />
        <TextInput
          accessibilityLabel="Pack name"
          maxLength={40}
          onChangeText={(name) => onUpdatePack(category.id, { name })}
          placeholder={strings.packNamePlaceholder}
          placeholderTextColor={colors.inkFaint}
          style={[styles.nameInput, font(19, 600)]}
          value={category.name}
        />
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Share ${category.name}`}
          hitSlop={10}
          onPress={() => onShare(category.id)}
          scaleTo={0.85}
          style={styles.shareButton}
        >
          <Ionicons name="share-outline" size={20} color={colors.accent} />
        </PressableScale>
      </View>
      </FloatingHeader>

      <QuestionEditorModal
        visible={Boolean(editor)}
        pair={editor?.pair ?? null}
        categoryId={category.id}
        strings={strings}
        initialLanguage={language}
        onSave={onSaveQuestion}
        onClose={() => setEditor(null)}
      />
      <AppDialog config={dialog} onClose={() => setDialog(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
  },
  header: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
  },
  backButton: {
    width: 32,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  shareButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiInput: {
    width: 40,
    height: 40,
    borderRadius: radii.control,
    backgroundColor: colors.surface,
    textAlign: 'center',
    color: colors.ink,
    padding: 0,
    ...webInputReset,
  },
  nameInput: {
    flex: 1,
    color: colors.ink,
    paddingHorizontal: 8,
    paddingVertical: 8,
    ...webInputReset,
  },
  content: {
    paddingBottom: spacing.xxl,
    paddingTop: spacing.xs,
  },
  editIcon: {
    marginRight: 10,
  },
  tintedText: {
    color: colors.accent,
  },
  questionCopy: {
    flex: 1,
    paddingRight: 8,
  },
  questionText: {
    color: colors.ink,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 5,
  },
  metaChip: {
    color: colors.inkMuted,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 2,
    letterSpacing: 0.5,
  },
});
