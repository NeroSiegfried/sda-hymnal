import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius, Shadows } from '../../src/constants/theme';
import AppShell from '../../src/components/AppShell';
import { useCustomHymns } from '../../src/store/customHymns';
import { useAuth } from '../../src/store/auth';
import { useSuggestions } from '../../src/store/suggestions';
import { useAws } from '../../src/store/aws';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { importHymnsFromXml, exportHymnsToXml } from '../../src/utils/hymn-xml';

export default function CreateTab() {
  const router = useRouter();
  const { customHymns, deleteHymn, addHymn } = useCustomHymns();
  const { user } = useAuth();
  const { submitSuggestion } = useSuggestions();
  const { isConfigured: awsConfigured } = useAws();

  const handleDelete = (number: number, title: string) => {
    Alert.alert('Delete Hymn', `Are you sure you want to delete "${title}"?`, [
      { text: 'Cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteHymn(number) },
    ]);
  };

  const handleSuggest = async (number: number) => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to suggest hymns to the community.', [
        { text: 'Cancel' },
        { text: 'Sign In', onPress: () => router.push('/auth') },
      ]);
      return;
    }
    const hymn = customHymns.find(h => h.number === number);
    if (!hymn) return;

    Alert.alert(
      'Suggest Hymn',
      `Submit "${hymn.title}" as a suggestion for the community?`,
      [
        { text: 'Cancel' },
        {
          text: 'Submit',
          onPress: async () => {
            const { number: _, ...hymnData } = hymn;
            await submitSuggestion(hymnData, user.id, user.displayName);
            Alert.alert('Submitted!', 'Your hymn has been submitted for community review.');
          },
        },
      ],
    );
  };

  const handleImportXml = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/xml', 'text/xml'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const picked = result.assets[0];
      const file = new File(picked.uri);
      const xmlString = await file.text();
      const hymns = importHymnsFromXml(xmlString);

      if (hymns.length === 0) {
        Alert.alert('No Hymns', 'The XML file did not contain any hymns.');
        return;
      }

      if (hymns.length === 1) {
        Alert.alert(
          'Import Hymn',
          `Import "${hymns[0].title}"?`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Import',
              onPress: async () => {
                try {
                  await addHymn(hymns[0]);
                  Alert.alert('Success', 'Hymn imported successfully!');
                } catch (e: any) {
                  Alert.alert('Import Error', e.message);
                }
              },
            },
          ],
        );
      } else {
        const titles = hymns.slice(0, 5).map(h => `• ${h.title}`).join('\n');
        const extra = hymns.length > 5 ? `\n…and ${hymns.length - 5} more` : '';
        Alert.alert(
          `Import ${hymns.length} Hymns`,
          `Found:\n${titles}${extra}\n\nImport all?`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Import All',
              onPress: async () => {
                try {
                  let imported = 0;
                  for (const h of hymns) {
                    await addHymn(h);
                    imported++;
                  }
                  Alert.alert('Success', `${imported} hymns imported!`);
                } catch (e: any) {
                  Alert.alert('Import Error', e.message);
                }
              },
            },
          ],
        );
      }
    } catch (error: any) {
      Alert.alert('Import Failed', 'Could not parse the XML file. ' + error.message);
    }
  };

  const handleExportAll = async () => {
    if (customHymns.length === 0) {
      Alert.alert('No Hymns', 'You have no custom hymns to export.');
      return;
    }
    try {
      const xml = exportHymnsToXml(customHymns);
      const filename = `sda_hymnal_collection_${customHymns.length}_hymns.xml`;
      const file = new File(Paths.cache, filename);
      file.create();
      file.write(xml);

      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('Error', 'Sharing is not available on this device');
        return;
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: 'text/xml',
        dialogTitle: `Export ${customHymns.length} hymns`,
      });
    } catch (e: any) {
      Alert.alert('Export Error', e.message);
    }
  };

  return (
    <AppShell>
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Create Hymns</Text>
        <Text style={styles.subtitle}>
          Compose your own hymns or import from sheet music images
        </Text>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push('/hymn/create')}
        >
          <Ionicons name="musical-notes-outline" size={32} color={Colors.accent} />
          <Text style={styles.actionTitle}>Manual Entry</Text>
          <Text style={styles.actionDesc}>Enter notes and lyrics step by step</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push('/hymn/scan')}
        >
          <Ionicons name="camera-outline" size={32} color={Colors.accent} />
          <Text style={styles.actionTitle}>Scan Sheet</Text>
          <Text style={styles.actionDesc}>Extract notes using AI</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.actionsRow, { marginTop: Spacing.md }]}>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={handleImportXml}
        >
          <Ionicons name="download-outline" size={28} color={Colors.accent} />
          <Text style={styles.actionTitle}>Import XML</Text>
          <Text style={styles.actionDesc}>Import one or many hymns</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={handleExportAll}
        >
          <Ionicons name="share-outline" size={28} color={Colors.accent} />
          <Text style={styles.actionTitle}>Export All</Text>
          <Text style={styles.actionDesc}>Share all custom hymns</Text>
        </TouchableOpacity>
      </View>

      {/* Advanced AWS Settings */}
      <View style={styles.novaSection}>
        <View style={styles.novaBadge}>
          <Ionicons name="sparkles" size={14} color={Colors.accent} />
          <Text style={styles.novaBadgeText}>Powered by Amazon Nova</Text>
        </View>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionCard, styles.novaCard]}
            onPress={() => router.push('/hymn/harmonize')}
          >
            <Ionicons name="sparkles" size={32} color={Colors.accent} />
            <Text style={styles.actionTitle}>Nova Harmonizer</Text>
            <Text style={styles.actionDesc}>AI generates 4-part SATB harmony from a melody</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, awsConfigured ? styles.settingsCardOk : styles.settingsCardWarn]}
            onPress={() => router.push('/hymn/aws-settings')}
          >
            <Ionicons
              name={awsConfigured ? 'shield-checkmark' : 'key-outline'}
              size={32}
              color={awsConfigured ? Colors.success : Colors.warning}
            />
            <Text style={styles.actionTitle}>AWS Settings</Text>
            <Text style={styles.actionDesc}>
              {awsConfigured ? 'Credentials configured ✓' : 'Set up AWS credentials'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {customHymns.length > 0 && (
        <View style={styles.listSection}>
          <Text style={styles.listTitle}>Your Hymns ({customHymns.length})</Text>
          {customHymns.map((h) => (
            <View key={h.number} style={styles.hymnRow}>
              <TouchableOpacity
                style={styles.hymnInfo}
                onPress={() => router.push(`/hymn/${h.number}`)}
              >
                <Text style={styles.hymnNumber}>#{h.number}</Text>
                <View style={styles.hymnText}>
                  <Text style={styles.hymnTitle} numberOfLines={1}>{h.title}</Text>
                  <Text style={styles.hymnMeta}>
                    {h.keySignature} • {h.timeSignature} • {h.verses.length} verse{h.verses.length !== 1 ? 's' : ''}
                  </Text>
                </View>
              </TouchableOpacity>
              <View style={styles.hymnActions}>
                <TouchableOpacity
                  onPress={() => router.push(`/hymn/edit?id=${h.number}`)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={styles.actionIconBtn}
                >
                  <Ionicons name="create-outline" size={18} color={Colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleSuggest(h.number)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={styles.actionIconBtn}
                >
                  <Ionicons name="share-outline" size={18} color={Colors.accent} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleDelete(h.number, h.title)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={styles.actionIconBtn}
                >
                  <Ionicons name="trash-outline" size={18} color={Colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {customHymns.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="document-text-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.emptyText}>No custom hymns yet</Text>
          <Text style={styles.emptySubtext}>
            Tap "Manual Entry" to create your first hymn
          </Text>
        </View>
      )}
    </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.text,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  actionCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.xs,
  },
  actionTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  actionDesc: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    textAlign: 'center',
  },

  /* Nova AI section */
  novaSection: {
    marginBottom: Spacing.lg,
  },
  novaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  novaBadgeText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.accent,
  },
  novaCard: {
    borderColor: Colors.accent + '30',
    backgroundColor: Colors.accent + '06',
  },
  settingsCardOk: {
    borderColor: Colors.success + '30',
  },
  settingsCardWarn: {
    borderColor: Colors.warning + '40',
    backgroundColor: Colors.warning + '06',
  },

  listSection: {
    marginTop: Spacing.sm,
  },
  listTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  hymnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hymnInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  hymnNumber: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.accent,
    minWidth: 40,
  },
  hymnText: {
    flex: 1,
  },
  hymnTitle: {
    fontSize: FontSize.md,
    fontWeight: '500',
    color: Colors.text,
  },
  hymnMeta: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  hymnActions: {
    flexDirection: 'row',
    gap: 4,
  },
  actionIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xl * 2,
    gap: Spacing.sm,
  },
  emptyText: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  emptySubtext: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
