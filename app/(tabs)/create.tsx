import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { useCustomHymns } from '../../src/store/customHymns';

export default function CreateTab() {
  const router = useRouter();
  const { customHymns, deleteHymn } = useCustomHymns();

  return (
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
          style={[styles.actionCard, styles.actionCardDisabled]}
          disabled
        >
          <Ionicons name="camera-outline" size={32} color={Colors.textMuted} />
          <Text style={[styles.actionTitle, styles.textDisabled]}>Scan Image</Text>
          <Text style={[styles.actionDesc, styles.textDisabled]}>Coming soon</Text>
        </TouchableOpacity>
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
              <TouchableOpacity
                onPress={() => deleteHymn(h.number)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="trash-outline" size={20} color={Colors.error} />
              </TouchableOpacity>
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
  actionCardDisabled: {
    opacity: 0.5,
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
  textDisabled: {
    color: Colors.textMuted,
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
