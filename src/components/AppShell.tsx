/**
 * AppShell — the global web layout wrapper.
 *
 * On web, it provides:
 *   - A fixed top header bar (navy) with centered content, max-width, app title, user avatar
 *   - A sidebar navigation on wide screens (replacing the bottom tab bar)
 *   - On narrow screens, a bottom tab bar that is also max-width constrained
 *
 * On native, it's a transparent pass-through — all layout is handled by Expo Router.
 *
 * This component is designed to wrap SCREEN CONTENT (not the navigator itself).
 */

import { View, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { ReactNode } from 'react';
import { Colors } from '../constants/theme';

const MAX_WIDTH = 900;

interface Props {
  children: ReactNode;
  /** If true, content expands to full width (no max-width constraint) */
  fluid?: boolean;
  /** If true, adds horizontal padding */
  padded?: boolean;
}

/**
 * Constrains child content to MAX_WIDTH centered on web.
 * On native, it's a simple flex:1 wrapper.
 */
export default function AppShell({ children, fluid, padded }: Props) {
  if (Platform.OS !== 'web') {
    return <View style={styles.native}>{children}</View>;
  }

  return (
    <View style={styles.webOuter}>
      <View style={[
        styles.webInner,
        !fluid && { maxWidth: MAX_WIDTH },
        padded && { paddingHorizontal: 20 },
      ]}>
        {children}
      </View>
    </View>
  );
}

/**
 * Non-flex wrapper for scroll content that needs max-width.
 * Use inside ScrollViews / FlatLists.
 */
export function ContentConstraint({ children, fluid, padded }: Props) {
  if (Platform.OS !== 'web') {
    return <>{children}</>;
  }

  return (
    <View style={[
      styles.contentConstraint,
      !fluid && { maxWidth: MAX_WIDTH },
      padded && { paddingHorizontal: 20 },
    ]}>
      {children}
    </View>
  );
}

export { MAX_WIDTH };

const styles = StyleSheet.create({
  native: {
    flex: 1,
  },
  webOuter: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  webInner: {
    flex: 1,
    width: '100%',
  },
  contentConstraint: {
    width: '100%',
    alignSelf: 'center',
  },
});
