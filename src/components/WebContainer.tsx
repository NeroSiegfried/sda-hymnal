/**
 * WebContainer — constrains content to a max-width on wide screens.
 * On mobile, it's a transparent pass-through (no overhead).
 * Provides the polished "centered content" layout seen in modern web apps.
 */

import { View, Platform, StyleSheet, ViewStyle } from 'react-native';
import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  style?: ViewStyle;
  wide?: boolean; // use wider max-width (e.g. for list views)
}

const MAX_WIDTH = 720;
const MAX_WIDTH_WIDE = 960;

export default function WebContainer({ children, style, wide }: Props) {
  if (Platform.OS !== 'web') {
    return <View style={[styles.native, style]}>{children}</View>;
  }

  return (
    <View style={styles.outerWeb}>
      <View style={[styles.innerWeb, { maxWidth: wide ? MAX_WIDTH_WIDE : MAX_WIDTH }, style]}>
        {children}
      </View>
    </View>
  );
}

/** Wraps just children inside max-width without flex:1 (for scroll content) */
export function WebContentWrapper({ children, style, wide }: Props) {
  if (Platform.OS !== 'web') {
    return <>{children}</>;
  }

  return (
    <View style={[styles.contentWrapper, { maxWidth: wide ? MAX_WIDTH_WIDE : MAX_WIDTH }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  native: {
    flex: 1,
  },
  outerWeb: {
    flex: 1,
    alignItems: 'center',
  },
  innerWeb: {
    flex: 1,
    width: '100%',
  },
  contentWrapper: {
    width: '100%',
    alignSelf: 'center',
  },
});
