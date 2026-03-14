/**
 * Theme / color constants for the SDA Hymnal app.
 * Refined palette: warm neutrals, deep navy, and subtle gold.
 * Inspired by modern design systems (Apple HIG, Material You).
 */

export const Colors = {
  // Primary palette
  primary: '#1C3553',        // Rich navy
  primaryLight: '#2D5A8A',   // Lighter navy for hover / focus
  primaryDark: '#0E1F33',    // Deep midnight

  accent: '#C49A2A',         // Warm gold
  accentLight: '#DBBA5C',    // Soft gold highlight
  accentSubtle: 'rgba(196, 154, 42, 0.08)', // Tint for backgrounds

  // Backgrounds
  background: '#F7F5F0',     // Warm parchment
  surface: '#FFFFFF',        // White cards
  surfaceAlt: '#EFECE4',     // Cream tint
  surfaceElevated: '#FFFFFF', // Elevated card (with shadow)

  // Text
  text: '#1A1A1A',           // Near-black
  textSecondary: '#555555',  // Medium gray
  textLight: '#FFFFFF',      // On dark backgrounds
  textMuted: '#999999',      // Placeholder / disabled

  // Voice part colors (refined, less saturated)
  soprano: '#D64545',        // Warm red
  alto: '#D4842A',           // Amber
  tenor: '#3478BE',          // Sky blue
  bass: '#2E9E5E',           // Emerald

  // Utility
  border: '#DDD8CE',         // Warm border
  borderLight: '#ECEAE4',    // Subtle divider
  divider: '#EAE6DC',        // Section divider
  favourite: '#D64545',      // Heart red
  success: '#2E9E5E',
  warning: '#E5A218',
  error: '#D64545',

  // Sheet music
  staff: '#333333',
  noteHead: '#1A1A1A',
  highlight: 'rgba(196, 154, 42, 0.15)',

  // Glass / overlay
  backdrop: 'rgba(0, 0, 0, 0.4)',
  glass: 'rgba(255, 255, 255, 0.85)',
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
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  title: 28,
  hero: 36,
};

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  round: 999,
};

/** Consistent shadow presets */
export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
} as const;
