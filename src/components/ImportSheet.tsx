import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { questionSetPrompt } from '../content/llmPrompt';
import type { UIStrings } from '../i18n';
import { colors, font, radii, spacing, webInputReset } from '../theme';
import { BottomSheet } from './BottomSheet';
import { PrimaryButton } from './PrimaryButton';

type ImportSheetProps = {
  visible: boolean;
  strings: UIStrings;
  // Returns true when the import succeeded (the sheet closes itself then).
  onImportText: (text: string) => Promise<boolean>;
  onChooseFile: () => void;
  onClose: () => void;
};

// One place for every way of getting questions in: paste JSON, pick a
// file, or copy the AI prompt that produces the JSON.
export function ImportSheet({
  visible,
  strings,
  onImportText,
  onChooseFile,
  onClose,
}: ImportSheetProps) {
  const [text, setText] = useState('');
  const [promptCopied, setPromptCopied] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (visible) {
      setPromptCopied(false);
    }
  }, [visible]);

  const submitText = async () => {
    setImporting(true);
    try {
      const success = await onImportText(text);
      if (success) {
        setText('');
        onClose();
      }
    } finally {
      setImporting(false);
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Text style={[styles.title, font(20, 600)]}>{strings.importDialogTitle}</Text>
      <Text style={[styles.message, font(14, 400)]}>{strings.importDialogMessage}</Text>
      <TextInput
        accessibilityLabel={strings.pasteJsonPlaceholder}
        autoCapitalize="none"
        autoCorrect={false}
        multiline
        onChangeText={setText}
        placeholder={strings.pasteJsonPlaceholder}
        placeholderTextColor={colors.inkFaint}
        style={[styles.pasteField, font(13, 400)]}
        value={text}
      />
      <View style={styles.actions}>
        <PrimaryButton
          title={strings.importAction}
          disabled={!text.trim()}
          loading={importing}
          onPress={() => void submitText()}
          style={styles.action}
        />
        <PrimaryButton
          title={strings.chooseFile}
          variant="secondary"
          onPress={onChooseFile}
          style={styles.action}
        />
        <PrimaryButton
          title={promptCopied ? strings.copied : strings.copyPrompt}
          variant="ghost"
          onPress={() => {
            void Clipboard.setStringAsync(questionSetPrompt);
            setPromptCopied(true);
          }}
          style={styles.action}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.ink,
  },
  message: {
    color: colors.inkMuted,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  pasteField: {
    minHeight: 110,
    maxHeight: 200,
    marginTop: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    color: colors.ink,
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlignVertical: 'top',
    ...webInputReset,
  },
  actions: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  action: {
    minHeight: 50,
  },
});
