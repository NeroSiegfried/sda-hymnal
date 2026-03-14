import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '../src/constants/theme';
import { useAuth } from '../src/store/auth';

export default function AuthScreen() {
  const router = useRouter();
  const { user, signIn, signUp, signOut, isPowerUser } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Required', 'Please fill in all fields.');
      return;
    }
    if (mode === 'signup' && !displayName.trim()) {
      Alert.alert('Required', 'Please enter a display name.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        await signUp(displayName, email, password);
        Alert.alert('Welcome!', 'Your account has been created.');
      } else {
        await signIn(email, password);
      }
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  if (user) {
    return (
      <>
        <Stack.Screen options={{ title: 'Account' }} />
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
          <View style={styles.profileCard}>
            <Ionicons name="person-circle" size={72} color={Colors.primary} />
            <Text style={styles.profileName}>{user.displayName}</Text>
            <Text style={styles.profileEmail}>{user.email}</Text>
            <View style={[styles.roleBadge, isPowerUser && styles.roleBadgePower]}>
              {isPowerUser && <Ionicons name="star" size={12} color={Colors.textLight} />}
              <Text style={[styles.roleText, isPowerUser && styles.roleTextPower]}>
                {isPowerUser ? 'Power User' : 'Regular User'}
              </Text>
            </View>
          </View>

          {isPowerUser && (
            <View style={styles.infoCard}>
              <Ionicons name="shield-checkmark" size={20} color={Colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>Power User Privileges</Text>
                <Text style={styles.infoText}>
                  You can approve or reject community suggestions, and promote hymns to the official collection.
                </Text>
              </View>
            </View>
          )}

          <TouchableOpacity style={styles.signOutBtn} onPress={async () => {
            await signOut();
            Alert.alert('Signed Out', 'You have been signed out.');
          }}>
            <Ionicons name="log-out-outline" size={20} color={Colors.error} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </ScrollView>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: mode === 'signup' ? 'Create Account' : 'Sign In' }} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.authIcon}>
            <Ionicons name="person-add-outline" size={48} color={Colors.primary} />
          </View>

          <Text style={styles.authTitle}>
            {mode === 'signup' ? 'Create Account' : 'Welcome Back'}
          </Text>
          <Text style={styles.authSubtitle}>
            {mode === 'signup'
              ? 'Sign up to suggest hymns and vote on suggestions.'
              : 'Sign in to your account.'}
          </Text>

          {mode === 'signup' && (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Display Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Your name"
                placeholderTextColor={Colors.textMuted}
                value={displayName}
                onChangeText={setDisplayName}
                autoCapitalize="words"
              />
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="email@example.com"
              placeholderTextColor={Colors.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor={Colors.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, loading && { opacity: 0.5 }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.submitText}>
              {loading ? 'Please wait…' : mode === 'signup' ? 'Create Account' : 'Sign In'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.switchBtn}
            onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
          >
            <Text style={styles.switchText}>
              {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
              <Text style={styles.switchLink}>
                {mode === 'signin' ? 'Sign Up' : 'Sign In'}
              </Text>
            </Text>
          </TouchableOpacity>

          <View style={styles.noteBox}>
            <Ionicons name="information-circle" size={16} color={Colors.accent} />
            <Text style={styles.noteText}>
              The first account created automatically becomes a power user. Data is stored locally on your device.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xl },
  authIcon: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: Colors.surfaceAlt, justifyContent: 'center', alignItems: 'center',
    alignSelf: 'center', marginBottom: Spacing.lg, marginTop: Spacing.lg,
  },
  authTitle: {
    fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text,
    textAlign: 'center', marginBottom: Spacing.xs,
  },
  authSubtitle: {
    fontSize: FontSize.md, color: Colors.textSecondary,
    textAlign: 'center', marginBottom: Spacing.lg,
  },
  fieldGroup: { marginBottom: Spacing.md },
  label: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text, marginBottom: 4 },
  input: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2, fontSize: FontSize.md, color: Colors.text,
  },
  submitBtn: {
    backgroundColor: Colors.primary, paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg, alignItems: 'center', marginTop: Spacing.sm,
  },
  submitText: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textLight },
  switchBtn: { alignItems: 'center', marginTop: Spacing.lg },
  switchText: { fontSize: FontSize.md, color: Colors.textSecondary },
  switchLink: { color: Colors.primary, fontWeight: '600' },
  noteBox: {
    flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg,
    padding: Spacing.md, backgroundColor: Colors.surfaceAlt,
    borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border,
  },
  noteText: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 18 },
  profileCard: {
    alignItems: 'center', padding: Spacing.lg,
    backgroundColor: Colors.surface, borderRadius: BorderRadius.lg,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.md,
  },
  profileName: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text, marginTop: Spacing.sm },
  profileEmail: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 2 },
  roleBadge: {
    marginTop: Spacing.sm, flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: Spacing.md, paddingVertical: 4,
    borderRadius: BorderRadius.lg, backgroundColor: Colors.surfaceAlt,
    borderWidth: 1, borderColor: Colors.border,
  },
  roleBadgePower: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  roleText: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textSecondary },
  roleTextPower: { color: Colors.textLight },
  infoCard: {
    flexDirection: 'row', gap: Spacing.sm, padding: Spacing.md,
    backgroundColor: Colors.surfaceAlt, borderRadius: BorderRadius.lg,
    borderWidth: 1, borderColor: Colors.accent + '40', marginBottom: Spacing.md,
  },
  infoTitle: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text, marginBottom: 2 },
  infoText: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 18 },
  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm,
    paddingVertical: Spacing.md, borderRadius: BorderRadius.lg,
    borderWidth: 1, borderColor: Colors.error,
  },
  signOutText: { fontSize: FontSize.md, fontWeight: '600', color: Colors.error },
});
