import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ActionSheet } from '../components/ActionSheet';
import { AppDialog, type DialogConfig } from '../components/AppDialog';
import { FadeInView } from '../components/FadeInView';
import { FloatingHeader } from '../components/FloatingHeader';
import { ImportSheet } from '../components/ImportSheet';
import { ListGroup, ListRow } from '../components/ListGroup';
import { PressableScale } from '../components/PressableScale';
import { type QuestionDraft } from '../components/QuestionEditorModal';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { Stepper } from '../components/Stepper';
import { categoryName, languageNames, type UIStrings } from '../i18n';
import { REPEAT_MEMORY_MAX } from '../appState';
import { VariableBlurContainer } from '../../modules/variable-blur';
import { colors, font, spacing } from '../theme';
import type { Category, Language, QuestionPair, Settings } from '../types';
import { PackEditorScreen } from './PackEditorScreen';

const languageOptions: Language[] = ['en', 'de'];
const MEMORY_STEP = 5;

type SettingsScreenProps = {
  settings: Settings;
  categories: Category[];
  questionPairs: QuestionPair[];
  strings: UIStrings;
  playerCount: number;
  maxImpostors: number;
  onChange: (settings: Settings) => void;
  onImportText: (text: string) => Promise<boolean>;
  onImportFile: () => void;
  onShareCategory: (categoryId: string) => void;
  onAddPack: () => string;
  onUpdatePack: (id: string, changes: { name?: string; emoji?: string }) => void;
  onDeletePack: (id: string) => void;
  onSaveQuestion: (draft: QuestionDraft) => void;
  onDeleteQuestion: (pairId: string) => void;
  onRestoreBuiltIns: () => void;
  onClearHistory: () => void;
  // App's Android back handler calls this first; return true when the
  // press was consumed inside settings (closed pack view / edit mode).
  backHandlerRef: MutableRefObject<(() => boolean) | null>;
  onClose: () => void;
};

export function SettingsScreen({
  settings,
  categories,
  questionPairs,
  strings,
  playerCount,
  maxImpostors,
  onChange,
  onImportText,
  onImportFile,
  onShareCategory,
  onAddPack,
  onUpdatePack,
  onDeletePack,
  onSaveQuestion,
  onDeleteQuestion,
  onRestoreBuiltIns,
  onClearHistory,
  backHandlerRef,
  onClose,
}: SettingsScreenProps) {
  const [dialog, setDialog] = useState<DialogConfig | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [openPackId, setOpenPackId] = useState<string | null>(null);
  const [historyCleared, setHistoryCleared] = useState(false);
  const [restored, setRestored] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(112);
  const feedbackTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(
    () => () => {
      feedbackTimers.current.forEach(clearTimeout);
    },
    [],
  );

  useEffect(() => {
    backHandlerRef.current = () => {
      if (openPackId) {
        setOpenPackId(null);
        return true;
      }
      if (editMode) {
        setEditMode(false);
        return true;
      }
      return false;
    };
    return () => {
      backHandlerRef.current = null;
    };
  }, [openPackId, editMode, backHandlerRef]);

  const flashFeedback = (setter: (value: boolean) => void) => {
    setter(true);
    feedbackTimers.current.push(setTimeout(() => setter(false), 1800));
  };

  const adjustImpostors = (delta: number) => {
    const next = Math.min(maxImpostors, Math.max(1, settings.impostorCount + delta));
    onChange({ ...settings, impostorCount: next });
  };

  const adjustMemory = (delta: number) => {
    const next = Math.min(
      REPEAT_MEMORY_MAX,
      Math.max(0, settings.repeatMemorySize + delta),
    );
    onChange({ ...settings, repeatMemorySize: next });
  };

  const toggleCategory = (categoryId: string) => {
    const enabled = settings.enabledCategoryIds.includes(categoryId);
    const nextIds = enabled
      ? settings.enabledCategoryIds.filter((id) => id !== categoryId)
      : [...settings.enabledCategoryIds, categoryId];
    if (!nextIds.length) {
      return;
    }
    onChange({ ...settings, enabledCategoryIds: nextIds });
  };

  const confirmDeletePack = (category: Category) => {
    setDialog({
      title: strings.deletePackTitle,
      message: strings.deletePackMessage(
        categoryName(category, settings.language) || strings.packNamePlaceholder,
      ),
      actions: [
        { label: strings.cancel, variant: 'ghost' },
        {
          label: strings.deleteAction,
          variant: 'reveal',
          onPress: () => onDeletePack(category.id),
        },
      ],
    });
  };

  const openPack = openPackId
    ? categories.find((category) => category.id === openPackId)
    : undefined;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.shell}>
        {openPack ? (
          <PackEditorScreen
            category={openPack}
            pairs={questionPairs.filter((pair) => pair.categoryId === openPack.id)}
            strings={strings}
            language={settings.language}
            onBack={() => setOpenPackId(null)}
            onUpdatePack={onUpdatePack}
            onShare={onShareCategory}
            onSaveQuestion={onSaveQuestion}
            onDeleteQuestion={onDeleteQuestion}
          />
        ) : (
          <>
            <VariableBlurContainer
              style={styles.blurContainer}
              topHeight={headerHeight + 44}
            >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[styles.content, { paddingTop: headerHeight + 48 }]}
            >
              <FadeInView delay={0}>
                <ListGroup footer={strings.impostorHint(maxImpostors, playerCount)}>
                  <ListRow label={strings.impostors} minHeight={54}
                    right={
                      <Stepper
                        value={settings.impostorCount}
                        onDecrement={() => adjustImpostors(-1)}
                        onIncrement={() => adjustImpostors(1)}
                        canDecrement={settings.impostorCount > 1}
                        canIncrement={settings.impostorCount < maxImpostors}
                        decrementLabel="Decrease impostor count"
                        incrementLabel="Increase impostor count"
                      />
                    }
                  />
                </ListGroup>
              </FadeInView>

              <FadeInView delay={40}>
                <ListGroup
                  footer={strings.memoryHint(settings.repeatMemorySize)}
                  style={styles.groupSpacing}
                >
                  <ListRow label={strings.memoryTitle} minHeight={54}
                    right={
                      <Stepper
                        value={settings.repeatMemorySize}
                        onDecrement={() => adjustMemory(-MEMORY_STEP)}
                        onIncrement={() => adjustMemory(MEMORY_STEP)}
                        canDecrement={settings.repeatMemorySize > 0}
                        canIncrement={settings.repeatMemorySize < REPEAT_MEMORY_MAX}
                        decrementLabel="Decrease question memory"
                        incrementLabel="Increase question memory"
                      />
                    }
                  />
                </ListGroup>
              </FadeInView>

              <FadeInView delay={80}>
                <ListGroup
                  header={strings.questionPacks}
                  style={styles.groupSpacing}
                  headerAccessory={
                    <PressableScale
                      accessibilityRole="button"
                      accessibilityLabel={editMode ? 'Done editing' : 'Pack options'}
                      hitSlop={10}
                      onPress={() => (editMode ? setEditMode(false) : setMenuOpen(true))}
                      scaleTo={0.85}
                      style={styles.headerButton}
                    >
                      <Ionicons
                        name={editMode ? 'checkmark' : 'ellipsis-horizontal'}
                        size={17}
                        color={colors.accent}
                      />
                    </PressableScale>
                  }
                >
                  {editMode ? (
                    <ListRow
                      onPress={() => setOpenPackId(onAddPack())}
                      accessibilityLabel={strings.addQuestionSet}
                    >
                      <Ionicons
                        name="add-circle-outline"
                        size={22}
                        color={colors.accent}
                        style={styles.editIcon}
                      />
                      <Text style={[styles.tintedText, font(16, 500)]}>
                        {strings.addQuestionSet}
                      </Text>
                    </ListRow>
                  ) : null}
                  {categories.map((category) => {
                    const enabled = settings.enabledCategoryIds.includes(category.id);
                    const name =
                      categoryName(category, settings.language) ||
                      strings.packNamePlaceholder;
                    const count = questionPairs.filter(
                      (pair) => pair.categoryId === category.id,
                    ).length;
                    return (
                      <ListRow
                        key={category.id}
                        onPress={() =>
                          editMode ? setOpenPackId(category.id) : toggleCategory(category.id)
                        }
                        accessibilityRole={editMode ? 'button' : 'checkbox'}
                        accessibilityState={editMode ? undefined : { checked: enabled }}
                        accessibilityLabel={name}
                        value={editMode ? `${count}` : undefined}
                        accessory={
                          editMode ? 'chevron' : enabled ? 'checkmark' : 'none'
                        }
                        minHeight={52}
                      >
                        {editMode ? (
                          <PressableScale
                            accessibilityRole="button"
                            accessibilityLabel={`Delete ${name}`}
                            hitSlop={8}
                            onPress={() => confirmDeletePack(category)}
                            scaleTo={0.85}
                            style={styles.editIcon}
                          >
                            <Ionicons name="remove-circle" size={22} color={colors.danger} />
                          </PressableScale>
                        ) : null}
                        <View style={styles.emojiWrap}>
                          <Text style={styles.emoji}>{category.emoji}</Text>
                        </View>
                        <Text style={[styles.rowLabel, font(16, 400)]} numberOfLines={1}>
                          {name}
                        </Text>
                        {category.ageRating > 0 ? (
                          <Text style={[styles.ageBadge, font(11, 600)]}>
                            {category.ageRating}+
                          </Text>
                        ) : null}
                      </ListRow>
                    );
                  })}
                </ListGroup>
              </FadeInView>

              <FadeInView delay={120}>
                <ListGroup style={styles.groupSpacing}>
                  <ListRow
                    label={historyCleared ? strings.done : strings.allowRepeats}
                    tinted
                    disabled={historyCleared}
                    onPress={() => {
                      onClearHistory();
                      flashFeedback(setHistoryCleared);
                    }}
                  />
                  <ListRow
                    label={restored ? strings.done : strings.restoreBuiltIns}
                    tinted
                    disabled={restored}
                    onPress={() => {
                      onRestoreBuiltIns();
                      flashFeedback(setRestored);
                    }}
                  />
                </ListGroup>
              </FadeInView>

              <FadeInView delay={160}>
                <ListGroup style={styles.groupSpacing}>
                  <ListRow label={strings.language} minHeight={52}
                    right={
                      <SegmentedControl
                        options={languageOptions}
                        labels={languageNames}
                        selected={settings.language}
                        onSelect={(language) => onChange({ ...settings, language })}
                      />
                    }
                  />
                  <ListRow label={strings.haptics} minHeight={52}
                    right={
                      <Switch
                        accessibilityLabel="Haptics"
                        onValueChange={(hapticsEnabled) =>
                          onChange({ ...settings, hapticsEnabled })
                        }
                        trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
                        thumbColor={colors.white}
                        // react-native-web's checked thumb defaults to teal.
                        {...({ activeThumbColor: colors.white } as object)}
                        value={settings.hapticsEnabled}
                      />
                    }
                  />
                </ListGroup>
              </FadeInView>
            </ScrollView>
            </VariableBlurContainer>
            <FloatingHeader onHeight={setHeaderHeight}>
              <View style={styles.headerInner}>
                <ScreenHeader title={strings.settingsTitle} onBack={onClose} large />
              </View>
            </FloatingHeader>
          </>
        )}
      </View>

      <ActionSheet
        visible={menuOpen}
        title={strings.questionPacks}
        actions={[
          { label: strings.importQuestions, onPress: () => setImportOpen(true) },
          { label: strings.editPacks, onPress: () => setEditMode(true) },
        ]}
        cancelLabel={strings.cancel}
        onClose={() => setMenuOpen(false)}
      />
      <ImportSheet
        visible={importOpen}
        strings={strings}
        onImportText={onImportText}
        onChooseFile={() => {
          setImportOpen(false);
          onImportFile();
        }}
        onClose={() => setImportOpen(false)}
      />
      <AppDialog config={dialog} onClose={() => setDialog(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  shell: {
    flex: 1,
  },
  blurContainer: {
    flex: 1,
  },
  headerInner: {
    paddingHorizontal: spacing.md,
  },
  content: {
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.md,
  },
  groupSpacing: {
    marginTop: spacing.lg,
  },
  headerButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editIcon: {
    marginRight: 10,
  },
  tintedText: {
    color: colors.accent,
  },
  emojiWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  emoji: {
    fontSize: 17,
  },
  rowLabel: {
    color: colors.ink,
    flexShrink: 1,
  },
  ageBadge: {
    color: colors.inkMuted,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
});
