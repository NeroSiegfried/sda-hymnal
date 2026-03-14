/**
 * Shared style classes for the SDA Hymnal app.
 *
 * These are reusable, composable building-blocks — the React Native
 * equivalent of a CSS class library.  Screen files import what they
 * need and compose via arrays: `style={[s.card, s.cardBordered]}`.
 *
 * Naming follows a BEM-ish convention:
 *   layout.*   – full-screen / structural
 *   card.*     – card surfaces
 *   list.*     – list rows & content
 *   text.*     – typographic classes
 *   badge.*    – small pills / chips
 *   btn.*      – buttons & touchable targets
 *   form.*     – inputs, search bars
 *   empty.*    – empty-state placeholders
 *   row.*      – flex-row helpers
 *   voice.*    – voice-part specific
 *   util.*     – misc helpers (spacers, dividers)
 */

import { StyleSheet, Platform } from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius, Shadows } from '../constants/theme';

/* ──────────────────────────────────────────────────────────
   Layout
   ────────────────────────────────────────────────────────── */
export const layout = StyleSheet.create({
  /** Flex-1 screen container with background colour */
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  /** Standard screen-level scroll content padding */
  screenPadding: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  /** Centred error/empty full-screen container */
  centred: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
});

/* ──────────────────────────────────────────────────────────
   Cards
   ────────────────────────────────────────────────────────── */
export const card = StyleSheet.create({
  base: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  bordered: {
    borderColor: Colors.border,
  },
  elevated: {
    ...Shadows.sm,
  },
  /** Tightly spaced card used in grids / action-card rows */
  action: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.xs,
  },
});

/* ──────────────────────────────────────────────────────────
   List items
   ────────────────────────────────────────────────────────── */
export const list = StyleSheet.create({
  /** Standard scrollable list content padding */
  content: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  /** A tappable row item (hymn, section, etc.) */
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.sm,
  },
  /** Info column that takes remaining space */
  itemBody: {
    flex: 1,
  },
});

/* ──────────────────────────────────────────────────────────
   Typography
   ────────────────────────────────────────────────────────── */
export const text = StyleSheet.create({
  hero: {
    fontSize: FontSize.hero,
    fontWeight: '800',
    color: Colors.text,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.text,
  },
  heading: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  body: {
    fontSize: FontSize.md,
    color: Colors.text,
  },
  secondary: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  caption: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  muted: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  tiny: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  light: {
    color: Colors.textLight,
  },
  bold: {
    fontWeight: '700',
  },
  semibold: {
    fontWeight: '600',
  },
  centre: {
    textAlign: 'center',
  },
  error: {
    fontSize: FontSize.xl,
    color: Colors.error,
  },
  accent: {
    color: Colors.accent,
  },
  primary: {
    color: Colors.primary,
  },
});

/* ──────────────────────────────────────────────────────────
   Badges & pills
   ────────────────────────────────────────────────────────── */
export const badge = StyleSheet.create({
  /** Circular number badge (e.g. hymn number, verse number) */
  circle: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: BorderRadius.round,
  },
  /** Small — 28×28 (verse numbers) */
  circleSm: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  /** Medium — 44×44 (hymn list numbers) */
  circleMd: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  /** Large — 48×48 */
  circleLg: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  primaryBg: {
    backgroundColor: Colors.primary,
  },
  accentBg: {
    backgroundColor: Colors.accent,
  },
  /** Inline status pill with border */
  status: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  /** Pill used in rows (count badge on sections list) */
  count: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.round,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: Spacing.sm,
  },
});

/* ──────────────────────────────────────────────────────────
   Buttons
   ────────────────────────────────────────────────────────── */
export const btn = StyleSheet.create({
  /** Small icon-only touchable (e.g. favourite heart, action icons) */
  icon: {
    padding: Spacing.sm,
  },
  /** Circular icon button with surface background */
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  /** Primary filled round button (play button etc.) */
  primaryRound: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.md,
  },
  /** Secondary 40×40 circle (stop, toggle) */
  secondaryRound: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  /** Small clear-search × button */
  clearSearch: {
    padding: 4,
  },
});

/* ──────────────────────────────────────────────────────────
   Forms / Inputs
   ────────────────────────────────────────────────────────── */
export const form = StyleSheet.create({
  /** Search bar container */
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    margin: Spacing.md,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.md,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: Platform.OS === 'web' ? Spacing.md : Spacing.sm + 2,
    fontSize: FontSize.md,
    color: Colors.text,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } as any : {}),
  },
});

/* ──────────────────────────────────────────────────────────
   Empty states
   ────────────────────────────────────────────────────────── */
export const empty = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: Spacing.xl * 2,
    gap: Spacing.sm,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});

/* ──────────────────────────────────────────────────────────
   Flex-row helpers
   ────────────────────────────────────────────────────────── */
export const row = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spaced: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  centred: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gap4: { gap: 4 },
  gap6: { gap: 6 },
  gap8: { gap: Spacing.sm },
  gap16: { gap: Spacing.md },
  wrap: { flexWrap: 'wrap' },
});

/* ──────────────────────────────────────────────────────────
   Toggle / segmented control
   ────────────────────────────────────────────────────────── */
export const toggle = StyleSheet.create({
  /** Outer pill container for a segmented control */
  bar: {
    flexDirection: 'row',
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.sm,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: BorderRadius.xl,
    padding: 3,
  },
  /** Single segment */
  segment: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    gap: 6,
  },
  segmentActive: {
    backgroundColor: Colors.primary,
    ...Shadows.sm,
  },
  segmentText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.primary,
  },
  segmentTextActive: {
    color: Colors.textLight,
  },
});

/* ──────────────────────────────────────────────────────────
   Voice parts
   ────────────────────────────────────────────────────────── */
export const voice = StyleSheet.create({
  /** Inline chip in the playback row */
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.round,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textMuted,
  },
});

/* ──────────────────────────────────────────────────────────
   Playback controls
   ────────────────────────────────────────────────────────── */
export const playback = StyleSheet.create({
  wrapper: {
    paddingTop: Spacing.xs,
  },
  progressTrack: {
    height: 3,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: 2,
  },
  time: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  controlsBar: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingBottom: 34,
    paddingTop: Spacing.xs,
    paddingHorizontal: Spacing.md,
    ...Shadows.lg,
  },
});

/* ──────────────────────────────────────────────────────────
   Utilities / spacers
   ────────────────────────────────────────────────────────── */
export const util = StyleSheet.create({
  flex1: { flex: 1 },
  mb4: { marginBottom: Spacing.xs },
  mb8: { marginBottom: Spacing.sm },
  mb16: { marginBottom: Spacing.md },
  mb24: { marginBottom: Spacing.lg },
  mt4: { marginTop: Spacing.xs },
  mt8: { marginTop: Spacing.sm },
  mt16: { marginTop: Spacing.md },
  mh16: { marginHorizontal: Spacing.md },
  ph16: { paddingHorizontal: Spacing.md },
  pv8: { paddingVertical: Spacing.sm },
  gap8: { gap: Spacing.sm },
  gap16: { gap: Spacing.md },
  spacer: { flex: 1 },
  selfCentre: { alignSelf: 'center' },
  mr16: { marginRight: Spacing.md },
  letterSpacing: { letterSpacing: 0.3 },
});
