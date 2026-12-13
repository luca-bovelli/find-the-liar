import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { questionSetPrompt } from '../content/llmPrompt';
import type { UIStrings } from '../i18n';
import { colors, font, layout, type, webInputReset } from '../theme';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';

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
      <Text style={[styles.title, font(type.h, 650)]}>{strings.importDialogTitle}</Text>
      <Text style={[styles.message, font(type.m)]}>{strings.importDialogMessage}</Text>
      <TextInput
        accessibilityLabel={strings.pasteJsonPlaceholder}
        autoCapitalize="none"
        autoCorrect={false}
        multiline
        onChangeText={setText}
        placeholder={strings.pasteJsonPlaceholder}
        placeholderTextColor={colors.t2}
        style={[styles.pasteField, font(type.field)]}
        value={text}
      />
      <View style={styles.actions}>
        <Button
          title={strings.importAction}
          variant="main"
          icon="import"
          disabled={!text.trim()}
          loading={importing}
          onPress={() => void submitText()}
        />
        <Button title={strings.chooseFile} onPress={onChooseFile} />
        <Button
          title={promptCopied ? strings.copied : strings.copyPrompt}
          onPress={() => {
            void Clipboard.setStringAsync(questionSetPrompt);
            setPromptCopied(true);
          }}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.t1,
  },
  message: {
    color: colors.t2,
    lineHeight: 20,
    marginTop: 6,
  },
  pasteField: {
    minHeight: 110,
    maxHeight: 200,
    marginTop: 16,
    borderRadius: layout.rRow,
    backgroundColor: colors.field,
    color: colors.t1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    textAlignVertical: 'top',
    ...webInputReset,
  },
  actions: {
    marginTop: 16,
    gap: layout.gap,
  },
});
