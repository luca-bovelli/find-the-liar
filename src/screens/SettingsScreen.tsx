import { useEffect, useState, type MutableRefObject } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppDialog, type DialogConfig } from '../components/AppDialog';
import { Button, RoundButton } from '../components/Button';
import { FadeInView } from '../components/FadeInView';
import { Icon } from '../components/Icon';
import { ImportSheet } from '../components/ImportSheet';
import { Menu } from '../components/Menu';
import { Page } from '../components/Page';
import { PageStack } from '../components/PageStack';
import { type QuestionDraft } from '../components/QuestionEditorModal';
import { CoverTile, Row, Section } from '../components/Rows';
import { SegmentedControl } from '../components/SegmentedControl';
import { Stepper } from '../components/Stepper';
import { Toast } from '../components/Toast';
import { Toggle } from '../components/Toggle';
import { categoryName, languageNames, type UIStrings } from '../i18n';
import { REPEAT_MEMORY_MAX } from '../appState';
import { colors, opacity } from '../theme';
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
  // The app's back handling (Android's back button, the browser's back)
  // calls this first; true when the step back happened inside settings
  // (closed a pack, or left edit mode).
  backHandlerRef: MutableRefObject<(() => boolean) | null>;
  // Tells the app how deep settings is (1 on the list, 2 in a pack), so
  // the browser's history can keep one entry per step.
  onDepthChange?: (depth: number) => void;
  onClose: () => void;
};

// A pack's enabled state: a white disc with a check, or an empty ring.
function Check({ on }: { on: boolean }) {
  return on ? (
    <View style={[styles.check, styles.checkOn]}>
      <Icon name="check" size={16} color={colors.bg} />
    </View>
  ) : (
    <View style={[styles.check, styles.checkOff]} />
  );
}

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
  onDepthChange,
  onClose,
}: SettingsScreenProps) {
  const [dialog, setDialog] = useState<DialogConfig | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [openPackId, setOpenPackId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);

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

  useEffect(() => {
    onDepthChange?.(openPackId ? 2 : 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openPackId]);

  const showToast = (message: string) => setToast({ message, id: Date.now() });

  const adjustImpostors = (delta: number) => {
    const next = Math.min(maxImpostors, Math.max(1, settings.impostorCount + delta));
    onChange({ ...settings, impostorCount: next });
  };

  const adjustMemory = (delta: number) => {
    const next = Math.min(REPEAT_MEMORY_MAX, Math.max(0, settings.repeatMemorySize + delta));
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
        { label: strings.deleteAction, variant: 'reveal', onPress: () => onDeletePack(category.id) },
      ],
    });
  };

  const openPack = openPackId
    ? categories.find((category) => category.id === openPackId)
    : undefined;

  const list = (
    <Page
      title={strings.settingsTitle}
      left={<RoundButton icon="back" label={strings.back} onPress={onClose} />}
      right={
        editMode ? (
          <Button title={strings.doneEditing} variant="glass" onPress={() => setEditMode(false)} />
        ) : (
          <RoundButton icon="more" label={strings.moreActions} onPress={() => setMenuOpen(true)} />
        )
      }
    >
      <View style={styles.sections}>
        <FadeInView delay={0}>
          <Section title={strings.gameSection}>
            <Row
              title={strings.impostors}
              subtitle={strings.impostorHint(maxImpostors, playerCount)}
              aside={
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
            <Row
              title={strings.memoryTitle}
              subtitle={strings.memoryHint(settings.repeatMemorySize)}
              aside={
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
          </Section>
        </FadeInView>

        <FadeInView delay={60}>
          <Section title={strings.questionPacks} inset="cover">
            {editMode ? (
              <Row
                title={strings.addQuestionSet}
                onPress={() => setOpenPackId(onAddPack())}
                cover={
                  <CoverTile>
                    <Icon name="plus" />
                  </CoverTile>
                }
              />
            ) : null}
            {categories.map((category) => {
              const enabled = settings.enabledCategoryIds.includes(category.id);
              const name = categoryName(category, settings.language) || strings.packNamePlaceholder;
              const count = questionPairs.filter((pair) => pair.categoryId === category.id).length;
              const subtitle = [
                strings.questionCount(count),
                category.ageRating > 0 ? `${category.ageRating}+` : '',
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <Row
                  key={category.id}
                  title={name}
                  subtitle={subtitle}
                  cover={
                    <CoverTile>
                      <Text style={styles.emoji}>{category.emoji}</Text>
                    </CoverTile>
                  }
                  onPress={() =>
                    editMode ? setOpenPackId(category.id) : toggleCategory(category.id)
                  }
                  accessibilityRole={editMode ? 'button' : 'checkbox'}
                  accessibilityState={editMode ? undefined : { checked: enabled }}
                  accessibilityLabel={name}
                  chevron={editMode}
                  aside={
                    editMode ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${strings.deleteAction} ${name}`}
                        hitSlop={8}
                        onPress={() => confirmDeletePack(category)}
                        style={({ pressed }) => [styles.iconButton, pressed && styles.iconPressed]}
                      >
                        <Icon name="trash" size={18} color={colors.danger} />
                      </Pressable>
                    ) : (
                      <Check on={enabled} />
                    )
                  }
                />
              );
            })}
          </Section>
        </FadeInView>

        <FadeInView delay={120}>
          <Section title={strings.appSection}>
            <Row
              title={strings.language}
              aside={
                <SegmentedControl
                  options={languageOptions}
                  labels={languageNames}
                  selected={settings.language}
                  onSelect={(language) => onChange({ ...settings, language })}
                />
              }
            />
            <Row
              title={strings.haptics}
              aside={
                <Toggle
                  accessibilityLabel={strings.haptics}
                  value={settings.hapticsEnabled}
                  onValueChange={(hapticsEnabled) => onChange({ ...settings, hapticsEnabled })}
                />
              }
            />
          </Section>
        </FadeInView>
      </View>
    </Page>
  );

  return (
    <View style={styles.shell}>
      <PageStack pageKey={openPack ? `pack:${openPack.id}` : 'settings'} depth={openPack ? 1 : 0}>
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
          list
        )}
      </PageStack>

      <Toast message={toast?.message ?? null} id={toast?.id} />
      <Menu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        items={[
          { label: strings.importQuestions, icon: 'import', onPress: () => setImportOpen(true) },
          { label: strings.editPacks, icon: 'edit', onPress: () => setEditMode(true) },
          {
            label: strings.allowRepeats,
            icon: 'repeat',
            onPress: () => {
              onClearHistory();
              showToast(strings.repeatsAllowed);
            },
          },
          {
            label: strings.restoreBuiltIns,
            icon: 'restore',
            onPress: () => {
              onRestoreBuiltIns();
              showToast(strings.builtInsRestored);
            },
          },
        ]}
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
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  sections: {
    gap: 32,
  },
  emoji: {
    fontSize: 22,
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: {
    backgroundColor: colors.t1,
  },
  checkOff: {
    borderWidth: 1.5,
    borderColor: colors.t2,
    opacity: opacity.inactive,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPressed: {
    backgroundColor: colors.fill,
  },
});
