import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppDialog, type DialogConfig } from '../components/AppDialog';
import { RoundButton } from '../components/Button';
import { Icon } from '../components/Icon';
import { ImportSheet } from '../components/ImportSheet';
import { Menu, type MenuAnchor, type MenuItem } from '../components/Menu';
import { Page } from '../components/Page';
import { PageStack } from '../components/PageStack';
import { type QuestionDraft } from '../components/QuestionEditorModal';
import { CoverTile, Row, Section } from '../components/Rows';
import { SegmentedControl } from '../components/SegmentedControl';
import { Stepper } from '../components/Stepper';
import { SwipeRow } from '../components/SwipeRow';
import { Toast } from '../components/Toast';
import { Toggle } from '../components/Toggle';
import { categoryName, languageNames, type UIStrings } from '../i18n';
import { REPEAT_MEMORY_MAX } from '../appState';
import { colors, layout, opacity } from '../theme';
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
  // (closed a pack).
  backHandlerRef: MutableRefObject<(() => boolean) | null>;
  // Tells the app how deep settings is (1 on the list, 2 in a pack), so
  // the browser's history can keep one entry per step.
  onDepthChange?: (depth: number) => void;
  onClose: () => void;
};

// Whether a pack is played: a white disc with a check, or an empty ring;
// a control of its own at the row's end (the row itself opens the pack).
function Check({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      aria-checked={on}
      accessibilityLabel={label}
      hitSlop={9}
      onPress={onPress}
      style={styles.checkHit}
    >
      {on ? (
        <View style={[styles.check, styles.checkOn]}>
          <Icon name="check" size={16} color={colors.bg} />
        </View>
      ) : (
        <View style={[styles.check, styles.checkOff]} />
      )}
    </Pressable>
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
  const [openPackId, setOpenPackId] = useState<string | null>(null);
  // a pack's menu, opened by holding its row, under (or over) it
  const [packMenu, setPackMenu] = useState<{ id: string; at: MenuAnchor } | null>(null);
  const rowRefs = useRef(new Map<string, View | null>());
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);

  useEffect(() => {
    backHandlerRef.current = () => {
      if (openPackId) {
        setOpenPackId(null);
        return true;
      }
      return false;
    };
    return () => {
      backHandlerRef.current = null;
    };
  }, [openPackId, backHandlerRef]);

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
        {
          label: strings.deleteAction,
          variant: 'reveal',
          onPress: () => onDeletePack(category.id),
        },
      ],
    });
  };

  const openMenuFor = (categoryId: string) => {
    rowRefs.current.get(categoryId)?.measureInWindow((x, y, width, height) => {
      setPackMenu({ id: categoryId, at: { x, y, width, height } });
    });
  };

  const menuCategory = packMenu
    ? categories.find((category) => category.id === packMenu.id)
    : undefined;
  const packMenuItems: MenuItem[] = menuCategory
    ? [
        settings.enabledCategoryIds.includes(menuCategory.id)
          ? {
              label: strings.packOff,
              icon: 'minus',
              onPress: () => toggleCategory(menuCategory.id),
            }
          : {
              label: strings.packOn,
              icon: 'check',
              onPress: () => toggleCategory(menuCategory.id),
            },
        {
          label: strings.shareAction,
          icon: 'share',
          onPress: () => onShareCategory(menuCategory.id),
        },
        {
          label: strings.deleteAction,
          icon: 'trash',
          destructive: true,
          onPress: () => confirmDeletePack(menuCategory),
        },
      ]
    : [];

  const openPack = openPackId
    ? categories.find((category) => category.id === openPackId)
    : undefined;

  const list = (
    <Page
      title={strings.settingsTitle}
      left={<RoundButton icon="back" label={strings.back} onPress={onClose} />}
      right={
        <RoundButton icon="more" label={strings.moreActions} onPress={() => setMenuOpen(true)} />
      }
    >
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

      {/* Every pack opens to its questions; its check plays it or leaves
          it out; swiped aside it deletes; held, it shows what else can be
          done to it (as iOS's lists do). */}
      <Section title={strings.questionPacks} inset="cover">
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
            <SwipeRow
              key={category.id}
              rowRef={(node) => {
                rowRefs.current.set(category.id, node);
              }}
              actionLabel={strings.deleteAction}
              confirms
              onAction={() => confirmDeletePack(category)}
              onMenu={() => openMenuFor(category.id)}
            >
              <Row
                title={name}
                subtitle={subtitle}
                cover={
                  <CoverTile>
                    <Text style={styles.emoji}>{category.emoji}</Text>
                  </CoverTile>
                }
                onPress={() => setOpenPackId(category.id)}
                onLongPress={() => openMenuFor(category.id)}
                accessibilityLabel={name}
                accessibilityActions={[
                  { name: 'toggle', label: enabled ? strings.packOff : strings.packOn },
                  { name: 'share', label: strings.shareAction },
                  { name: 'delete', label: strings.deleteAction },
                ]}
                onAccessibilityAction={(event) => {
                  const action = event.nativeEvent.actionName;
                  if (action === 'toggle') toggleCategory(category.id);
                  else if (action === 'share') onShareCategory(category.id);
                  else if (action === 'delete') confirmDeletePack(category);
                }}
                aside={
                  <Check on={enabled} label={name} onPress={() => toggleCategory(category.id)} />
                }
              />
            </SwipeRow>
          );
        })}
        <Row
          title={strings.addQuestionSet}
          onPress={() => setOpenPackId(onAddPack())}
          cover={
            <CoverTile>
              <Icon name="plus" />
            </CoverTile>
          }
        />
      </Section>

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
      <Menu
        visible={Boolean(packMenu)}
        at={packMenu?.at}
        onClose={() => setPackMenu(null)}
        items={packMenuItems}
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
  emoji: {
    fontSize: 22,
  },
  // the check's own touch area: a control's 44 px
  checkHit: {
    width: layout.control,
    height: layout.control,
    marginRight: -9,
    alignItems: 'center',
    justifyContent: 'center',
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
});
