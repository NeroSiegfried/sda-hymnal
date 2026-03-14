import { useState, useMemo } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { hymns } from '../../src/data/hymns';
import { useFavourites } from '../../src/store/favourites';
import { useCustomHymns } from '../../src/store/customHymns';
import { Colors } from '../../src/constants/theme';
import { Hymn } from '../../src/types';
import AppShell from '../../src/components/AppShell';
import { layout, list, form, text, badge, btn, empty, util } from '../../src/styles';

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
      style={list.item}
      onPress={() => router.push(`/hymn/${item.number}`)}
      activeOpacity={0.7}
    >
      <View style={[badge.circle, badge.circleMd, badge.primaryBg, util.mr16]}>
        <Text style={[text.caption, text.light, text.bold]}>{item.number}</Text>
      </View>
      <View style={list.itemBody}>
        <Text style={[text.body, text.semibold]} numberOfLines={1}>
          {item.title}
        </Text>
        {item.author && (
          <Text style={[text.caption, util.mt4]} numberOfLines={1}>
            {item.author}
          </Text>
        )}
      </View>
      <TouchableOpacity
        style={btn.icon}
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
    <AppShell>
      <View style={layout.screen}>
        <View style={form.searchBar}>
          <Ionicons name="search" size={18} color={Colors.textMuted} style={form.searchIcon} />
          <TextInput
            style={form.searchInput}
            placeholder="Search by number, title, or lyrics..."
            placeholderTextColor={Colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={btn.clearSearch}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <Text style={[text.muted, util.ph16, util.mb4, util.letterSpacing]}>
          {filtered.length} hymn{filtered.length !== 1 ? 's' : ''}
        </Text>

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.number.toString()}
          renderItem={renderItem}
          contentContainerStyle={list.content}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={empty.container}>
              <Ionicons name="search-outline" size={48} color={Colors.textMuted} />
              <Text style={empty.title}>No hymns found</Text>
              <Text style={empty.subtitle}>Try a different search term</Text>
            </View>
          }
        />
      </View>
    </AppShell>
  );
}
