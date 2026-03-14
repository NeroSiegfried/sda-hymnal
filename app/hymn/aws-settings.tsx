/**
 * AWS Settings Screen (Modal)
 *
 * Allows the user to enter/update/clear AWS credentials at runtime.
 * Credentials are stored securely in AsyncStorage — never baked into the bundle.
 */

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform,
  Linking,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { useAws } from '../../src/store/aws';

const REGIONS = [
  'us-east-1',
  'us-west-2',
  'eu-west-1',
  'eu-central-1',
  'ap-southeast-1',
  'ap-northeast-1',
];

export default function AwsSettingsScreen() {
  const router = useRouter();
  const { credentials, isConfigured, saveCredentials, clearCredentials } = useAws();

  const [region, setRegion] = useState('us-east-1');
  const [accessKeyId, setAccessKeyId] = useState('');
  const [secretAccessKey, setSecretAccessKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  useEffect(() => {
    if (credentials) {
      setRegion(credentials.region || 'us-east-1');
      setAccessKeyId(credentials.accessKeyId);
      setSecretAccessKey(credentials.secretAccessKey);
    }
  }, [credentials]);

  const handleSave = async () => {
    if (!accessKeyId.trim() && !secretAccessKey.trim()) {
      Alert.alert('Missing Field', 'Please enter at least one credential field.');
      return;
    }

    setIsSaving(true);
    try {
      await saveCredentials({
        region: region.trim() || 'us-east-1',
        accessKeyId: accessKeyId.trim(),
        secretAccessKey: secretAccessKey.trim(),
      });
      Alert.alert('Saved!', 'AWS credentials stored securely on this device.\n\nNote: Standard AWS Bedrock requires BOTH an Access Key ID and a Secret Access Key. If you only received a single API Key (e.g. from a hackathon proxy), please ensure your backend proxy is configured properly, otherwise AWS Bedrock calls may fail.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save credentials.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClear = () => {
    Alert.alert(
      'Clear Credentials',
      'Remove your AWS credentials from this device? Nova features will stop working until you re-enter them.',
      [
        { text: 'Cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await clearCredentials();
            setAccessKeyId('');
            setSecretAccessKey('');
            setRegion('us-east-1');
          },
        },
      ],
    );
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: '🔐 AWS Settings',
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.back()}
              style={{ paddingLeft: 8, paddingRight: 16 }}
            >
              <Ionicons name="close" size={24} color={Colors.textLight} />
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Status banner */}
        <View style={[styles.statusBanner, isConfigured ? styles.statusOk : styles.statusWarn]}>
          <Ionicons
            name={isConfigured ? 'checkmark-circle' : 'warning'}
            size={20}
            color={isConfigured ? Colors.success : Colors.warning}
          />
          <Text style={[styles.statusText, { color: isConfigured ? Colors.success : Colors.warning }]}>
            {isConfigured ? 'AWS credentials configured' : 'AWS credentials not set'}
          </Text>
        </View>

        {/* Security note */}
        <View style={styles.securityNote}>
          <Ionicons name="shield-checkmark" size={16} color={Colors.primary} />
          <Text style={styles.securityText}>
            Credentials are stored locally on your device using encrypted storage. They are never sent to any server except Amazon Bedrock.
          </Text>
        </View>

        {/* Setup instructions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Setup</Text>
          <View style={styles.stepList}>
            <StepItem number={1} text="Sign in to the AWS Console" />
            <StepItem number={2} text='Go to IAM → Users → Create user' />
            <StepItem number={3} text='Attach policy: AmazonBedrockFullAccess' />
            <StepItem number={4} text='Create access key (choose "Application running outside AWS")' />
            <StepItem number={5} text='Go to Amazon Bedrock → Model access → Enable Nova models' />
            <StepItem number={6} text='Paste your keys below' />
          </View>
          <TouchableOpacity
            style={styles.linkBtn}
            onPress={() => Linking.openURL('https://console.aws.amazon.com/iam/')}
          >
            <Ionicons name="open-outline" size={14} color={Colors.accent} />
            <Text style={styles.linkText}>Open AWS IAM Console</Text>
          </TouchableOpacity>
        </View>

        {/* Region */}
        <View style={styles.section}>
          <Text style={styles.label}>AWS Region / Proxy URL</Text>
          <Text style={styles.helpText}>Select a standard AWS region, or type a custom proxy URL below.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chipRow}>
              {REGIONS.map(r => (
                <TouchableOpacity
                  key={r}
                  style={[styles.chip, region === r && styles.chipActive]}
                  onPress={() => setRegion(r)}
                >
                  <Text style={[styles.chipText, region === r && styles.chipTextActive]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
          <TextInput
            style={[styles.input, { marginTop: Spacing.sm }]}
            value={region}
            onChangeText={setRegion}
            placeholder="us-east-1 or https://my-proxy.example.com"
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {/* Access Key ID */}
        <View style={styles.section}>
          <Text style={styles.label}>Access Key ID / API Key</Text>
          <Text style={styles.helpText}>
            Standard AWS: paste your IAM Access Key ID.
            Proxy/Gateway: paste your single API key here and enter the proxy URL above.
          </Text>
          <TextInput
            style={styles.input}
            value={accessKeyId}
            onChangeText={setAccessKeyId}
            placeholder="AKIAIOSFODNN7EXAMPLE"
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            spellCheck={false}
          />
        </View>

        {/* Secret Access Key */}
        <View style={styles.section}>
          <Text style={styles.label}>Secret Access Key (Optional)</Text>
          <View style={styles.secretRow}>
            <TextInput
              style={[styles.input, styles.secretInput]}
              value={secretAccessKey}
              onChangeText={setSecretAccessKey}
              placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry={!showSecret}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
            />
            <TouchableOpacity
              style={styles.eyeBtn}
              onPress={() => setShowSecret(s => !s)}
            >
              <Ionicons
                name={showSecret ? 'eye-off' : 'eye'}
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Actions */}
        <TouchableOpacity
          style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color={Colors.textLight} />
          ) : (
            <Ionicons name="save" size={20} color={Colors.textLight} />
          )}
          <Text style={styles.saveBtnText}>
            {isSaving ? 'Saving...' : 'Save Credentials'}
          </Text>
        </TouchableOpacity>

        {isConfigured && (
          <TouchableOpacity style={styles.clearBtn} onPress={handleClear}>
            <Ionicons name="trash-outline" size={18} color={Colors.error} />
            <Text style={styles.clearBtnText}>Clear Credentials</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </>
  );
}

function StepItem({ number, text }: { number: number; text: string }) {
  return (
    <View style={styles.stepItem}>
      <View style={styles.stepCircle}>
        <Text style={styles.stepNumber}>{number}</Text>
      </View>
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
  },

  /* Status */
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: 8,
    marginBottom: Spacing.lg,
  },
  statusOk: {
    backgroundColor: Colors.success + '15',
    borderWidth: 1,
    borderColor: Colors.success + '30',
  },
  statusWarn: {
    backgroundColor: Colors.warning + '15',
    borderWidth: 1,
    borderColor: Colors.warning + '30',
  },
  statusText: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },

  /* Security note */
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.primary + '08',
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    gap: 8,
    marginBottom: Spacing.lg,
  },
  securityText: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 16,
  },

  /* Sections */
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  helpText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginBottom: Spacing.sm,
    fontStyle: 'italic',
  },

  /* Steps */
  stepList: {
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumber: {
    color: Colors.textLight,
    fontSize: FontSize.xs,
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.text,
  },

  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.xs,
  },
  linkText: {
    fontSize: FontSize.sm,
    color: Colors.accent,
    fontWeight: '600',
  },

  /* Chips */
  chipRow: {
    flexDirection: 'row',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: FontSize.sm,
    color: Colors.text,
    fontWeight: '500',
  },
  chipTextActive: {
    color: Colors.textLight,
  },

  /* Input */
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    fontSize: FontSize.md,
    color: Colors.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  secretRow: {
    position: 'relative',
  },
  secretInput: {
    paddingRight: 44,
  },
  eyeBtn: {
    position: 'absolute',
    right: 10,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },

  /* Buttons */
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    gap: 10,
    marginBottom: Spacing.md,
    elevation: 3,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: Colors.textLight,
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.error + '40',
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.sm,
    gap: 8,
  },
  clearBtnText: {
    color: Colors.error,
    fontSize: FontSize.md,
    fontWeight: '600',
  },
});
