/**
 * HeaderUserButton — small avatar/icon in the top-right of the header.
 * Shows the user's initial if signed in, or a generic icon if not.
 * Tapping navigates to the auth screen.
 */

import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../store/auth';
import { Colors, FontSize, BorderRadius } from '../constants/theme';

export default function HeaderUserButton() {
  const router = useRouter();
  const { user, isPowerUser } = useAuth();

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={() => router.push('/auth')}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      {user ? (
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {user.displayName.charAt(0).toUpperCase()}
          </Text>
          {isPowerUser && (
            <View style={styles.powerDot}>
              <Ionicons name="star" size={6} color={Colors.textLight} />
            </View>
          )}
        </View>
      ) : (
        <View style={styles.guestCircle}>
          <Ionicons name="person-outline" size={16} color={Colors.textLight} />
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: 4,
  },
  avatarCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: Colors.textLight,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  powerDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.accent,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  guestCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
