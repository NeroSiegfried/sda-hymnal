import { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { hymns } from '../../src/data/hymns';
import { useFavourites } from '../../src/store/favourites';
import { useCustomHymns } from '../../src/store/customHymns';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { Hymn } from '../../src/types';

export default function HymnsScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();
  const { isFavourite, toggleFavourite } = useFavourites();
  const { customHymns } = useCustomHymns();

  const allHymns = useMemo(() => [...hymns, ...customHymns], [customHymns]);

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return allHymns;
    const q = searchQuery.toLowerCase().trim();
    return allHymns.filter(
      (h) =>
        h.title.toLowerCase().includes(q) ||
        h.number.toString().includes(q) ||
        h.author?.toLowerCase().includes(q) ||
        h.verses.some((v) => v.lines.some((l) => l.toLowerCase().includes(q)))
    );
  }, [searchQuery, allHymns]);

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
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={Colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by number, title, or lyrics..."
          placeholderTextColor={Colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
      </View>

      {/* Results count */}
      <Text style={styles.resultCount}>
        {filtered.length} hymn{filtered.length !== 1 ? 's' : ''}
      </Text>

      {/* Hymn List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.number.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No hymns found</Text>
            <Text style={styles.emptySubtext}>Try a different search term</Text>
          </View>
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    margin: Spacing.md,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: Spacing.md,
    fontSize: FontSize.lg,
    color: Colors.text,
  },
  resultCount: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xs,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  listContent: {
    paddingHorizontal: Spacing.md,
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
  emptySubtext: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
});
