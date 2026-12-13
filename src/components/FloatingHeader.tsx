import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { EdgeGlass } from './EdgeGlass';

type FloatingHeaderProps = {
  children: ReactNode;
  onHeight?: (height: number) => void;
};

// Apple's scroll-edge effect: the header floats over the scroll view on a
// progressive-blur glass edge, and content dissolves as it slides
// underneath. The owning screen pads its scroll content by the measured
// height.
export function FloatingHeader({ children, onHeight }: FloatingHeaderProps) {
  return (
    <View
      style={styles.wrap}
      onLayout={(event) => onHeight?.(event.nativeEvent.layout.height)}
    >
      <EdgeGlass edge="top" extension={44} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
});
