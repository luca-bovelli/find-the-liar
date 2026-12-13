import { unstable_createElement } from 'react-native-web';

// Fallboard's --glass-filter: what shows through the glass, blurred and lifted.
const FILTER = 'blur(8px) saturate(150%) brightness(1.08)';

export function GlassBackdrop() {
  return unstable_createElement('div', {
    style: {
      position: 'absolute',
      inset: 0,
      backdropFilter: FILTER,
      WebkitBackdropFilter: FILTER,
      pointerEvents: 'none',
    },
  });
}
