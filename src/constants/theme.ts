/**
 * Theme / color constants for the SDA Hymnal app.
 * Deep navy + gold accent evokes a classic hymnal aesthetic.
 */

export const Colors = {
  // Primary palette
  primary: '#1B3A5C',        // Deep navy
  primaryLight: '#2A5A8C',   // Lighter navy
  primaryDark: '#0F2440',    // Darker navy
  accent: '#C5922E',         // Gold accent
  accentLight: '#E8C36A',    // Light gold

  // Backgrounds
  background: '#F8F6F1',     // Warm cream/paper
  surface: '#FFFFFF',        // White cards
  surfaceAlt: '#EDE9E0',     // Slightly darker cream

  // Text
  text: '#1A1A1A',           // Near-black text
  textSecondary: '#5A5A5A',  // Gray text
  textLight: '#FFFFFF',      // White text on dark bg
  textMuted: '#8A8A8A',      // Muted/placeholder text

  // Voice part colors
  soprano: '#E74C3C',        // Red
  alto: '#E67E22',           // Orange
  tenor: '#2980B9',          // Blue
  bass: '#27AE60',           // Green

  // Utility
  border: '#D4CFC5',         // Warm gray border
  divider: '#E8E4DB',        // Subtle divider
  favourite: '#E74C3C',      // Heart red
  success: '#27AE60',
  warning: '#F39C12',
  error: '#E74C3C',

  // Sheet music
  staff: '#333333',          // Staff lines
  noteHead: '#1A1A1A',       // Note heads
  highlight: 'rgba(197, 146, 46, 0.2)', // Current beat highlight
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FontSize = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 24,
  title: 28,
  hero: 36,
};

export const BorderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  round: 999,
};
