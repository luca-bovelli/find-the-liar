import { AccessibilityInfo } from 'react-native';

// Reduce Motion (prefers-reduced-motion on the web): Fallboard turns its
// animations off and its page moves into quick cross-fades.
let reduced = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then((on) => {
    reduced = on;
  })
  .catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (on) => {
  reduced = on;
});

export function reduceMotion(): boolean {
  return reduced;
}
