import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors, radii, shadows, spacing } from '../theme';
import type { Category, Settings } from '../types';

type SettingsScreenProps = {
  settings: Settings;
  categories: Category[];
  playerCount: number;
  maxImpostors: number;
  customCategoryCount: number;
  customQuestionCount: number;
  isImporting: boolean;
  onChange: (settings: Settings) => void;
  onImportQuestionSet: () => void;
  onRemoveImported: () => void;
  onClearHistory: () => void;
  onClose: () => void;
};

export function SettingsScreen({
  settings,
  categories,
  playerCount,
  maxImpostors,
  customCategoryCount,
  customQuestionCount,
  isImporting,
  onChange,
  onImportQuestionSet,
  onRemoveImported,
  onClearHistory,
  onClose,
}: SettingsScreenProps) {
  const adjustImpostors = (delta: number) => {
    const next = Math.min(maxImpostors, Math.max(1, settings.impostorCount + delta));
    onChange({ ...settings, impostorCount: next });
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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.shell}>
        <ScreenHeader title="Settings" onBack={onClose} />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Round</Text>
            <Text style={styles.sectionDescription}>
              These choices are remembered for future rounds.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.settingCopy}>
              <Text style={styles.settingTitle}>Impostors</Text>
              <Text style={styles.settingDescription}>
                Maximum {maxImpostors} with {playerCount} players
              </Text>
            </View>
            <View style={styles.stepper}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Decrease impostor count"
                disabled={settings.impostorCount <= 1}
                onPress={() => adjustImpostors(-1)}
                style={({ pressed }) => [
                  styles.stepperButton,
                  pressed && styles.pressed,
                  settings.impostorCount <= 1 && styles.disabled,
                ]}
              >
                <Text style={styles.stepperSymbol}>−</Text>
              </Pressable>
              <Text style={styles.stepperValue}>{settings.impostorCount}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Increase impostor count"
                disabled={settings.impostorCount >= maxImpostors}
                onPress={() => adjustImpostors(1)}
                style={({ pressed }) => [
                  styles.stepperButton,
                  pressed && styles.pressed,
                  settings.impostorCount >= maxImpostors && styles.disabled,
                ]}
              >
                <Text style={styles.stepperSymbol}>+</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Question packs</Text>
            <Text style={styles.sectionDescription}>
              At least one pack must stay enabled.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Import a JSON question set"
            disabled={isImporting}
            onPress={onImportQuestionSet}
            style={({ pressed }) => [
              styles.importCard,
              pressed && styles.pressed,
              isImporting && styles.disabled,
            ]}
          >
            <View style={styles.importIconWrap}>
              {isImporting ? (
                <ActivityIndicator color={colors.accent} size="small" />
              ) : (
                <Text style={styles.importIcon}>↥</Text>
              )}
            </View>
            <View style={styles.importCopy}>
              <Text style={styles.importTitle}>
                {isImporting ? 'Importing…' : 'Import question set'}
              </Text>
              <Text style={styles.importDescription}>
                Choose a JSON file · saved only on this device
              </Text>
            </View>
            <Text style={styles.importChevron}>›</Text>
          </Pressable>

          {customQuestionCount > 0 ? (
            <View style={styles.importedSummary}>
              <Text style={styles.importedSummaryText}>
                {customQuestionCount} imported question {customQuestionCount === 1 ? 'pair' : 'pairs'}
                {customCategoryCount
                  ? ` · ${customCategoryCount} custom ${
                      customCategoryCount === 1 ? 'category' : 'categories'
                    }`
                  : ''}
              </Text>
              <Pressable
                accessibilityRole="button"
                hitSlop={10}
                onPress={onRemoveImported}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Text style={styles.removeImportedLabel}>Remove</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.categoryList}>
            {categories.map((category) => {
              const enabled = settings.enabledCategoryIds.includes(category.id);
              return (
                <Pressable
                  key={category.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: enabled }}
                  onPress={() => toggleCategory(category.id)}
                  style={({ pressed }) => [
                    styles.categoryCard,
                    enabled && styles.categoryCardEnabled,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.categoryEmojiWrap}>
                    <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                  </View>
                  <View style={styles.categoryCopy}>
                    <View style={styles.categoryTitleRow}>
                      <Text style={styles.categoryTitle}>{category.name}</Text>
                      {category.ageRating > 0 ? (
                        <Text style={styles.ageBadge}>{category.ageRating}+</Text>
                      ) : null}
                    </View>
                    <Text style={styles.categoryDescription}>{category.description}</Text>
                  </View>
                  <View style={[styles.checkbox, enabled && styles.checkboxEnabled]}>
                    {enabled ? <Text style={styles.checkmark}>✓</Text> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Feedback</Text>
          </View>
          <View style={styles.card}>
            <View style={styles.settingCopy}>
              <Text style={styles.settingTitle}>Haptics</Text>
              <Text style={styles.settingDescription}>Subtle feedback for important actions</Text>
            </View>
            <Switch
              accessibilityLabel="Haptics"
              onValueChange={(hapticsEnabled) => onChange({ ...settings, hapticsEnabled })}
              trackColor={{ false: '#CBC6D3', true: '#A995FF' }}
              thumbColor={settings.hapticsEnabled ? colors.accent : colors.white}
              value={settings.hapticsEnabled}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={onClearHistory}
            style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}
          >
            <Text style={styles.resetLabel}>Reset used-question history</Text>
          </Pressable>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  shell: { flex: 1, paddingHorizontal: spacing.lg },
  content: { paddingBottom: spacing.xxl },
  sectionHeader: { marginTop: spacing.lg, marginBottom: spacing.md },
  sectionTitle: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.7,
  },
  sectionDescription: {
    color: colors.inkMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  card: {
    minHeight: 82,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.card,
  },
  settingCopy: { flex: 1, paddingRight: spacing.md },
  settingTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  settingDescription: { color: colors.inkMuted, fontSize: 13, marginTop: 4 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    padding: 4,
  },
  stepperButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperSymbol: { color: colors.ink, fontSize: 24, fontWeight: '700', lineHeight: 26 },
  stepperValue: { color: colors.ink, width: 34, textAlign: 'center', fontWeight: '900' },
  categoryList: { gap: spacing.sm },
  importCard: {
    minHeight: 82,
    padding: 12,
    borderRadius: radii.lg,
    backgroundColor: colors.accentSoft,
    borderWidth: 1.5,
    borderColor: '#CFC3FF',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  importIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importIcon: {
    color: colors.accent,
    fontSize: 27,
    fontWeight: '800',
    lineHeight: 29,
  },
  importCopy: { flex: 1, paddingHorizontal: 12 },
  importTitle: { color: colors.accentDark, fontSize: 16, fontWeight: '900' },
  importDescription: { color: '#665793', fontSize: 12, lineHeight: 17, marginTop: 3 },
  importChevron: { color: colors.accent, fontSize: 30, fontWeight: '300' },
  importedSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -4,
    marginBottom: spacing.md,
    paddingHorizontal: 4,
  },
  importedSummaryText: { color: colors.inkMuted, fontSize: 12, fontWeight: '700' },
  removeImportedLabel: { color: colors.danger, fontSize: 12, fontWeight: '900' },
  categoryCard: {
    minHeight: 86,
    padding: 12,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryCardEnabled: { borderColor: colors.accent, backgroundColor: '#FBFAFF' },
  categoryEmojiWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryEmoji: { fontSize: 24 },
  categoryCopy: { flex: 1, paddingHorizontal: 12 },
  categoryTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryTitle: { color: colors.ink, fontSize: 16, fontWeight: '900' },
  categoryDescription: { color: colors.inkMuted, fontSize: 13, lineHeight: 18, marginTop: 3 },
  ageBadge: {
    color: colors.accentDark,
    backgroundColor: colors.accentSoft,
    borderRadius: radii.pill,
    overflow: 'hidden',
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontSize: 11,
    fontWeight: '900',
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#CFC8DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxEnabled: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkmark: { color: colors.white, fontSize: 16, fontWeight: '900' },
  resetButton: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  resetLabel: { color: colors.danger, fontSize: 15, fontWeight: '800' },
  pressed: { opacity: 0.68, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.3 },
});
