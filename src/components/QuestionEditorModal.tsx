import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { languageNames, type UIStrings } from '../i18n';
import { colors, font, layout, type, webInputReset } from '../theme';
import type { AnswerType, Language, QuestionPair } from '../types';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Icon } from './Icon';
import { SegmentedControl } from './SegmentedControl';

// A saved question; `id` is missing while the question is still new.
export type QuestionDraft = Omit<QuestionPair, 'id'> & { id?: string };

type QuestionEditorModalProps = {
  visible: boolean;
  // Null when creating a new question.
  pair: QuestionPair | null;
  categoryId: string;
  strings: UIStrings;
  initialLanguage: Language;
  onSave: (draft: QuestionDraft) => void;
  // Offered for a saved question; the sheet closes and the caller confirms.
  onDelete?: (pairId: string) => void;
  onClose: () => void;
};

const answerTypeOptions: AnswerType[] = ['shortText', 'number', 'rating', 'name'];
const languageTabs: Language[] = ['en', 'de'];

type LanguageFields = {
  majority: string;
  impostor: string;
  placeholder: string;
};

const emptyFields: LanguageFields = { majority: '', impostor: '', placeholder: '' };

function fieldsFromPair(pair: QuestionPair | null): Record<Language, LanguageFields> {
  return {
    en: pair
      ? {
          majority: pair.questions[0] ?? '',
          impostor: pair.questions[1] ?? '',
          placeholder: pair.placeholder ?? '',
        }
      : { ...emptyFields },
    de: pair?.translations?.de
      ? {
          majority: pair.translations.de.questions[0] ?? '',
          impostor: pair.translations.de.questions[1] ?? '',
          placeholder: pair.translations.de.placeholder ?? '',
        }
      : { ...emptyFields },
  };
}

// English is the base content; German is optional but must be complete
// (both questions) to be saved.
export function QuestionEditorModal({
  visible,
  pair,
  categoryId,
  strings,
  initialLanguage,
  onSave,
  onDelete,
  onClose,
}: QuestionEditorModalProps) {
  const [tab, setTab] = useState<Language>(initialLanguage);
  const [fields, setFields] = useState<Record<Language, LanguageFields>>(() =>
    fieldsFromPair(pair),
  );
  const [answerType, setAnswerType] = useState<AnswerType>(pair?.answerType ?? 'shortText');

  useEffect(() => {
    if (visible) {
      setFields(fieldsFromPair(pair));
      setAnswerType(pair?.answerType ?? 'shortText');
      setTab(initialLanguage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, pair]);

  const setField = (language: Language, key: keyof LanguageFields, value: string) => {
    setFields((current) => ({
      ...current,
      [language]: { ...current[language], [key]: value },
    }));
  };

  const en = fields.en;
  const de = fields.de;
  const enValid =
    Boolean(en.majority.trim()) &&
    Boolean(en.impostor.trim()) &&
    en.majority.trim().toLowerCase() !== en.impostor.trim().toLowerCase();
  const deComplete = Boolean(de.majority.trim()) && Boolean(de.impostor.trim());
  const deEmpty = !de.majority.trim() && !de.impostor.trim();
  const canSave = enValid && (deComplete || deEmpty);

  const save = () => {
    const draft: QuestionDraft = {
      ...(pair?.id ? { id: pair.id } : {}),
      categoryId,
      questions: [en.majority.trim(), en.impostor.trim()],
      answerType,
      ...(en.placeholder.trim() ? { placeholder: en.placeholder.trim() } : {}),
      ...(pair?.minPlayers ? { minPlayers: pair.minPlayers } : {}),
      ...(pair?.tags?.length ? { tags: pair.tags } : {}),
      ...(deComplete
        ? {
            translations: {
              de: {
                questions: [de.majority.trim(), de.impostor.trim()],
                ...(de.placeholder.trim() ? { placeholder: de.placeholder.trim() } : {}),
              },
            },
          }
        : {}),
    };
    onSave(draft);
    onClose();
  };

  const active = fields[tab];
  const field = (label: string, key: keyof LanguageFields, multiline: boolean, placeholder?: string) => (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, font(type.s, 500)]}>{label}</Text>
      <TextInput
        multiline={multiline}
        onChangeText={(value) => setField(tab, key, value)}
        placeholder={placeholder}
        placeholderTextColor={colors.t2}
        style={[styles.field, font(type.field)]}
        value={active[key]}
      />
    </View>
  );

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <SegmentedControl
        options={languageTabs}
        labels={languageNames}
        selected={tab}
        onSelect={setTab}
        stretch
        flat
      />

      <ScrollView
        style={styles.fieldScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {field(strings.majorityQuestionLabel, 'majority', true)}
        {field(strings.impostorQuestionLabel, 'impostor', true)}
        {field(strings.placeholderLabel, 'placeholder', false, strings.answerPlaceholders[answerType])}
        <View style={styles.typeWrap}>
          <SegmentedControl
            options={answerTypeOptions}
            labels={strings.questionTypeLabels}
            selected={answerType}
            onSelect={setAnswerType}
            stretch
            flat
          />
        </View>
      </ScrollView>

      <View style={styles.actions}>
        {pair && onDelete ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.deleteAction}
            onPress={() => {
              onClose();
              onDelete(pair.id);
            }}
            style={({ pressed }) => [styles.delete, pressed && styles.deletePressed]}
          >
            <Icon name="trash" color={colors.danger} />
          </Pressable>
        ) : null}
        <View style={styles.spacer} />
        <Button title={strings.cancel} onPress={onClose} />
        <Button title={strings.save} variant="main" disabled={!canSave} onPress={save} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  fieldScroll: {
    maxHeight: 400,
    marginTop: 4,
  },
  fieldGroup: {
    marginTop: 16,
    gap: 6,
  },
  fieldLabel: {
    color: colors.t2,
    paddingHorizontal: 4,
  },
  field: {
    borderRadius: layout.rRow,
    backgroundColor: colors.fill,
    color: colors.t1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    textAlignVertical: 'top',
    ...webInputReset,
  },
  typeWrap: {
    marginTop: 20,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.gap,
    marginTop: 20,
  },
  spacer: {
    flex: 1,
  },
  delete: {
    width: layout.control,
    height: layout.control,
    borderRadius: layout.control / 2,
    backgroundColor: colors.lane,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deletePressed: {
    backgroundColor: colors.fill,
  },
});
