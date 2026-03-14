/**
 * WebStyleInjector — injects a global <style> tag on web to constrain
 * Expo Router's header and tab bar to a max-width.
 *
 * On native this is a no-op.
 *
 * Expo Router renders the header and tab bar outside our component tree,
 * so the only way to style them on web is via CSS.
 */

import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Colors } from '../constants/theme';

const MAX_WIDTH = 900;

const GLOBAL_CSS = `
/* ═══════════════════════════════════════════════════════════
   SDA Hymnal — Global Web Layout Overrides
   Constrains header + tab bar content to max-width
   ═══════════════════════════════════════════════════════════ */

/* The Expo Router stack header bar — constrain its inner content */
header {
  max-width: ${MAX_WIDTH}px !important;
  margin-left: auto !important;
  margin-right: auto !important;
  width: 100% !important;
}

/* Tab bar bottom — constrain to max-width */
[role="tablist"] {
  max-width: ${MAX_WIDTH}px !important;
  margin-left: auto !important;
  margin-right: auto !important;
  width: 100% !important;
}

/* Body and root background */
html, body {
  background-color: ${Colors.background} !important;
}

body {
  margin: 0;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* Smooth scrolling */
* {
  scroll-behavior: smooth;
}

/* Remove ugly focus outlines, replace with subtle ring */
*:focus-visible {
  outline: 2px solid rgba(196, 154, 42, 0.5) !important;
  outline-offset: 2px !important;
}

/* Selection color */
::selection {
  background-color: rgba(196, 154, 42, 0.25);
}

/* Custom scrollbar (webkit) */
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background-color: rgba(0, 0, 0, 0.15);
  border-radius: 3px;
}
::-webkit-scrollbar-thumb:hover {
  background-color: rgba(0, 0, 0, 0.25);
}
`;

export default function WebStyleInjector() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const existingStyle = document.getElementById('sda-hymnal-global-css');
    if (existingStyle) return; // Already injected

    const style = document.createElement('style');
    style.id = 'sda-hymnal-global-css';
    style.textContent = GLOBAL_CSS;
    document.head.appendChild(style);

    return () => {
      style.remove();
    };
  }, []);

  return null;
}
