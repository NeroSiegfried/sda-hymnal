import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { hymns } from '../../src/data/hymns';
import { useFavourites } from '../../src/store/favourites';
import { Colors } from '../../src/constants/theme';
import { Hymn } from '../../src/types';
import AppShell from '../../src/components/AppShell';
import { layout, list, text, badge, btn, empty, util } from '../../src/styles';

export default function FavouritesScreen() {
  const router = useRouter();
  const { favourites, toggleFavourite } = useFavourites();

  const favouriteHymns = hymns.filter(h => favourites.has(h.number));

  const renderItem = ({ item }: { item: Hymn }) => (
    <TouchableOpacity
      style={[list.item, { borderColor: Colors.border }]}
      onPress={() => router.push(`/hymn/${item.number}`)}
      activeOpacity={0.7}
    >
      <View style={[badge.circle, badge.circleLg, badge.primaryBg, util.mr16]}>
        <Text style={[text.body, text.light, text.bold]}>{item.number}</Text>
      </View>
      <View style={list.itemBody}>
        <Text style={[text.heading]} numberOfLines={1}>{item.title}</Text>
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
        <Ionicons name="heart" size={22} color={Colors.favourite} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <AppShell>
      <View style={layout.screen}>
        {favouriteHymns.length === 0 ? (
          <View style={layout.centred}>
            <Ionicons name="heart-outline" size={64} color={Colors.textMuted} />
            <Text style={[empty.title, util.mt16]}>No favourites yet</Text>
            <Text style={[empty.subtitle, util.mt8]}>
              Tap the heart icon on any hymn to add it here
            </Text>
          </View>
        ) : (
          <FlatList
            data={favouriteHymns}
            keyExtractor={(item) => item.number.toString()}
            renderItem={renderItem}
            contentContainerStyle={[list.content, util.pv8]}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </AppShell>
  );
}
