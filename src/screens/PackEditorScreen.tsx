import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { AppDialog, type DialogConfig } from '../components/AppDialog';
import { RoundButton } from '../components/Button';
import { Icon } from '../components/Icon';
import { Menu, type MenuAnchor } from '../components/Menu';
import { Page } from '../components/Page';
import { QuestionEditorModal, type QuestionDraft } from '../components/QuestionEditorModal';
import { CoverTile, Row, Section } from '../components/Rows';
import { Squircle } from '../components/Squircle';
import { SwipeRow } from '../components/SwipeRow';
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
// its questions are rows. A tap on one opens it to edit; swiped aside it
// deletes; held, it shows both.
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
  const [questionMenu, setQuestionMenu] = useState<{ pair: QuestionPair; at: MenuAnchor } | null>(
    null,
  );
  const rowRefs = useRef(new Map<string, View | null>());
  const openMenuFor = (pair: QuestionPair) => {
    rowRefs.current.get(pair.id)?.measureInWindow((x, y, width, height) => {
      setQuestionMenu({ pair, at: { x, y, width, height } });
    });
  };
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
            <Squircle style={styles.emojiTile}>
              <TextInput
                accessibilityLabel="Pack emoji"
                maxLength={4}
                onChangeText={(emoji) => onUpdatePack(category.id, { emoji })}
                style={styles.emoji}
                value={category.emoji}
              />
            </Squircle>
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
              <SwipeRow
                key={pair.id}
                rowRef={(node) => {
                  rowRefs.current.set(pair.id, node);
                }}
                actionLabel={strings.deleteAction}
                onAction={() => onDeleteQuestion(pair.id)}
                onMenu={() => openMenuFor(pair)}
              >
                <Row
                  onPress={() => setEditor({ pair })}
                  onLongPress={() => openMenuFor(pair)}
                  chevron
                  accessibilityLabel={localized[0]}
                  accessibilityActions={[
                    { name: 'edit', label: strings.editAction },
                    { name: 'delete', label: strings.deleteAction },
                  ]}
                  onAccessibilityAction={(event) => {
                    if (event.nativeEvent.actionName === 'edit') setEditor({ pair });
                    else if (event.nativeEvent.actionName === 'delete') onDeleteQuestion(pair.id);
                  }}
                >
                  <Text style={[styles.question, font(type.l, 600)]} numberOfLines={2}>
                    {localized[0]}
                  </Text>
                  <Text style={[styles.meta, font(type.s)]}>{meta}</Text>
                </Row>
              </SwipeRow>
            );
          })}
        </Section>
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
      <Menu
        visible={Boolean(questionMenu)}
        at={questionMenu?.at}
        onClose={() => setQuestionMenu(null)}
        items={
          questionMenu
            ? [
                {
                  label: strings.editAction,
                  icon: 'edit',
                  onPress: () => setEditor({ pair: questionMenu.pair }),
                },
                {
                  label: strings.deleteAction,
                  icon: 'trash',
                  destructive: true,
                  onPress: () => onDeleteQuestion(questionMenu.pair.id),
                },
              ]
            : []
        }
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
    gap: 4,
  },
  emojiTile: {
    width: 72,
    height: 72,
    borderRadius: layout.rCard,
    backgroundColor: colors.lane,
    marginBottom: 12,
    overflow: 'hidden',
  },
  emoji: {
    flex: 1,
    color: colors.t1,
    fontSize: 36,
    textAlign: 'center',
    padding: 0,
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
