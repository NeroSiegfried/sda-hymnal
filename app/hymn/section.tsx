import { useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { hymns } from '../../src/data/hymns';
import { sectionMap } from '../../src/data/sections';
import { useFavourites } from '../../src/store/favourites';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { Hymn } from '../../src/types';
import { Stack } from 'expo-router';

export default function SectionDetailScreen() {
  const { sectionId } = useLocalSearchParams<{ sectionId: string }>();
  const router = useRouter();
  const { isFavourite, toggleFavourite } = useFavourites();

  const section = sectionMap.get(sectionId || '');
  const sectionHymns = useMemo(
    () => hymns.filter(h => h.sectionIds.includes(sectionId || '')),
    [sectionId]
  );

  const renderItem = ({ item }: { item: Hymn }) => (
    <TouchableOpacity
      style={styles.hymnItem}
      onPress={() => router.push(`/hymn/${item.number}`)}
      activeOpacity={0.7}
    >
      <View style={styles.hymnNumber}>
        <Text style={styles.hymnNumberText}>{item.number}</Text>
      </View>
      <View style={styles.hymnInfo}>
        <Text style={styles.hymnTitle} numberOfLines={1}>
          {item.title}
        </Text>
        {item.author && (
          <Text style={styles.hymnAuthor} numberOfLines={1}>
            {item.author}
          </Text>
        )}
      </View>
      <TouchableOpacity
        style={styles.favButton}
        onPress={() => toggleFavourite(item.number)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons
          name={isFavourite(item.number) ? 'heart' : 'heart-outline'}
          size={22}
          color={isFavourite(item.number) ? Colors.favourite : Colors.textMuted}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <>
      <Stack.Screen options={{ title: section?.name || 'Section' }} />
      <View style={styles.container}>
        {section?.description && (
          <Text style={styles.description}>{section.description}</Text>
        )}
        <FlatList
          data={sectionHymns}
          keyExtractor={(item) => item.number.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="musical-notes-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No hymns in this section</Text>
            </View>
          }
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  description: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    fontStyle: 'italic',
  },
  listContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  hymnItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hymnNumber: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  hymnNumberText: {
    color: Colors.textLight,
    fontWeight: '700',
    fontSize: FontSize.md,
  },
  hymnInfo: {
    flex: 1,
  },
  hymnTitle: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  hymnAuthor: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  favButton: {
    padding: Spacing.sm,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: FontSize.xl,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: Spacing.md,
  },
});
