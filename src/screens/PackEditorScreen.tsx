import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { AppDialog, type DialogConfig } from '../components/AppDialog';
import { RoundButton } from '../components/Button';
import { FadeInView } from '../components/FadeInView';
import { Icon } from '../components/Icon';
import { Page } from '../components/Page';
import {
  QuestionEditorModal,
  type QuestionDraft,
} from '../components/QuestionEditorModal';
import { CoverTile, Row, Section } from '../components/Rows';
import type { UIStrings } from '../i18n';
import { colors, font, layout, type, webInputReset } from '../theme';
import type { Category, Language, QuestionPair } from '../types';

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

// A pack's page: its emoji and name head it as a large title you can edit,
// its questions are rows, and each opens the question sheet.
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
  const name = category.translations?.[language]?.name ?? category.name;

  const confirmDeleteQuestion = (pairId: string) => {
    setDialog({
      title: strings.deleteQuestionTitle,
      actions: [
        { label: strings.cancel, variant: 'ghost' },
        { label: strings.deleteAction, variant: 'reveal', onPress: () => onDeleteQuestion(pairId) },
      ],
    });
  };

  return (
    <View style={styles.shell}>
      <Page
        keyboardAvoiding
        keyboardShouldPersistTaps="handled"
        barTitle={name || strings.packNamePlaceholder}
        left={<RoundButton icon="back" label={strings.back} onPress={onBack} />}
        right={
          <RoundButton
            icon="share"
            label={`Share ${name || strings.packNamePlaceholder}`}
            onPress={() => onShare(category.id)}
          />
        }
        header={
          <View style={styles.head}>
            <TextInput
              accessibilityLabel="Pack emoji"
              maxLength={4}
              onChangeText={(emoji) => onUpdatePack(category.id, { emoji })}
              style={styles.emoji}
              value={category.emoji}
            />
            <TextInput
              accessibilityLabel="Pack name"
              maxLength={40}
              onChangeText={(text) => onUpdatePack(category.id, { name: text })}
              placeholder={strings.packNamePlaceholder}
              placeholderTextColor={colors.t2}
              style={[styles.name, font(type.title, 700)]}
              value={category.name}
            />
            <Text style={[styles.count, font(type.m)]}>{strings.questionCount(pairs.length)}</Text>
          </View>
        }
      >
        <FadeInView delay={0}>
          <Section>
            <Row
              title={strings.addQuestion}
              onPress={() => setEditor({ pair: null })}
              cover={
                <CoverTile>
                  <Icon name="plus" />
                </CoverTile>
              }
            />
            {pairs.map((pair) => {
              const localized = pair.translations?.[language]?.questions ?? pair.questions;
              const meta = [
                strings.questionTypeLabels[pair.answerType],
                'EN',
                pair.translations?.de ? 'DE' : '',
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <Row key={pair.id} onPress={() => setEditor({ pair })} chevron accessibilityLabel={localized[0]}>
                  <Text style={[styles.question, font(type.l, 600)]} numberOfLines={2}>
                    {localized[0]}
                  </Text>
                  <Text style={[styles.meta, font(type.s)]}>{meta}</Text>
                </Row>
              );
            })}
          </Section>
        </FadeInView>
      </Page>

      <QuestionEditorModal
        visible={Boolean(editor)}
        pair={editor?.pair ?? null}
        categoryId={category.id}
        strings={strings}
        initialLanguage={language}
        onSave={onSaveQuestion}
        onDelete={(pairId) => confirmDeleteQuestion(pairId)}
        onClose={() => setEditor(null)}
      />
      <AppDialog config={dialog} onClose={() => setDialog(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  head: {
    gap: 6,
    paddingBottom: 24,
  },
  emoji: {
    width: 72,
    height: 72,
    borderRadius: layout.rCard,
    backgroundColor: colors.lane,
    color: colors.t1,
    fontSize: 36,
    textAlign: 'center',
    padding: 0,
    marginBottom: 10,
    ...webInputReset,
  },
  name: {
    color: colors.t1,
    padding: 0,
    ...webInputReset,
  },
  count: {
    color: colors.t2,
  },
  question: {
    color: colors.t1,
    lineHeight: 20,
  },
  meta: {
    color: colors.t2,
    marginTop: 3,
  },
});
