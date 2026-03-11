import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { hymns } from '../../src/data/hymns';
import { useFavourites } from '../../src/store/favourites';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { Hymn } from '../../src/types';

export default function FavouritesScreen() {
  const router = useRouter();
  const { favourites, toggleFavourite } = useFavourites();

  const favouriteHymns = hymns.filter(h => favourites.has(h.number));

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
        <Ionicons name="heart" size={22} color={Colors.favourite} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {favouriteHymns.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="heart-outline" size={64} color={Colors.textMuted} />
          <Text style={styles.emptyText}>No favourites yet</Text>
          <Text style={styles.emptySubtext}>
            Tap the heart icon on any hymn to add it here
          </Text>
        </View>
      ) : (
        <FlatList
          data={favouriteHymns}
          keyExtractor={(item) => item.number.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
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
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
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
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
});
