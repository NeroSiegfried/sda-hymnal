import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { sections } from '../../src/data/sections';
import { hymns } from '../../src/data/hymns';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { HymnSection } from '../../src/types';

export default function SectionsScreen() {
  const router = useRouter();

  const renderSection = ({ item }: { item: HymnSection }) => {
    const count = hymns.filter(h => h.sectionIds.includes(item.id)).length;

    return (
      <TouchableOpacity
        style={styles.sectionItem}
        onPress={() => router.push(`/hymn/section?sectionId=${item.id}`)}
        activeOpacity={0.7}
      >
        <View style={styles.sectionIcon}>
          <Ionicons name="musical-notes" size={24} color={Colors.accent} />
        </View>
        <View style={styles.sectionInfo}>
          <Text style={styles.sectionName}>{item.name}</Text>
          {item.description && (
            <Text style={styles.sectionDesc} numberOfLines={1}>
              {item.description}
            </Text>
          )}
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{count}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderSection}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Text style={styles.header}>Browse by Theme</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  header: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: Spacing.md,
  },
  sectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.highlight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  sectionInfo: {
    flex: 1,
  },
  sectionName: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  sectionDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  countBadge: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.round,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: Spacing.sm,
  },
  countText: {
    color: Colors.textLight,
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
});
