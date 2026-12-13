import { colors } from './theme/tokens';

// Fallboard's base page rules (dist/index.html "page"): text isn't
// selectable and a long press brings up nothing (as in an app), taps don't
// flash, keyboard focus shows a ring, and text fields still take selection.
const CSS = `
html { touch-action: pan-x pan-y; }
body {
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
}
input, textarea, [contenteditable="true"] {
  -webkit-user-select: text;
  user-select: text;
  -webkit-touch-callout: default;
}
img { -webkit-user-drag: none; }
:focus-visible:not(input):not(textarea) { outline: 2px solid ${colors.focus}; outline-offset: 2px; }
`;

let installed = false;

export function installWebStyles() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  const style = document.createElement('style');
  style.setAttribute('data-page-styles', '');
  style.textContent = CSS;
  document.head.appendChild(style);
}
