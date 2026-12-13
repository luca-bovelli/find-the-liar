import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, layout, type, underTop } from '../theme';
import { Glass } from './Glass';
import { useColumn } from './Page';

type ToastProps = {
  // A new message (or the same one again, with a new `id`) shows the toast.
  message: string | null;
  id?: number;
};

// Fallboard's toast (dist/index.html .toast, js/app.js toast): a short note
// on reading glass, centred just under the top controls, shown for seven
// seconds.
const SHOW_MS = 7000;

export function Toast({ message, id = 0 }: ToastProps) {
  const insets = useSafeAreaInsets();
  const column = useColumn();
  const [shown, setShown] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    setShown(message);
    const timer = setTimeout(() => setShown(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [message, id]);

  if (!shown) {
    return null;
  }
  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[
        styles.wrap,
        { top: insets.top + underTop, left: column.gutterLeft, right: column.gutterRight },
      ]}
    >
      <Glass read style={styles.toast}>
        <Text style={[styles.text, font(type.s)]}>{shown}</Text>
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 50,
  },
  toast: {
    maxWidth: '100%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: layout.rContinue,
  },
  text: {
    color: colors.t1,
    lineHeight: Math.round(type.s * 1.45),
  },
});
