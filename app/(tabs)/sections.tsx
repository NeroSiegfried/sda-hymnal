import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { sections } from '../../src/data/sections';
import { hymns } from '../../src/data/hymns';
import { Colors } from '../../src/constants/theme';
import { HymnSection } from '../../src/types';
import AppShell from '../../src/components/AppShell';
import { layout, list, text, badge, row, util } from '../../src/styles';

export default function SectionsScreen() {
  const router = useRouter();

  const renderSection = ({ item }: { item: HymnSection }) => {
    const count = hymns.filter(h => h.sectionIds.includes(item.id)).length;

    return (
      <TouchableOpacity
        style={[list.item, { borderColor: Colors.border }]}
        onPress={() => router.push(`/hymn/section?sectionId=${item.id}`)}
        activeOpacity={0.7}
      >
        <View style={[badge.circle, badge.circleMd, { backgroundColor: Colors.highlight }, util.mr16]}>
          <Ionicons name="musical-notes" size={24} color={Colors.accent} />
        </View>
        <View style={list.itemBody}>
          <Text style={[text.heading]} numberOfLines={1}>{item.name}</Text>
          {item.description && (
            <Text style={[text.caption, util.mt4]} numberOfLines={1}>
              {item.description}
            </Text>
          )}
        </View>
        <View style={badge.count}>
          <Text style={[text.caption, text.light, text.semibold]}>{count}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
      </TouchableOpacity>
    );
  };

  return (
    <AppShell>
      <View style={layout.screen}>
        <FlatList
          data={sections}
          keyExtractor={(item) => item.id}
          renderItem={renderSection}
          contentContainerStyle={[list.content, util.pv8]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={[text.title, text.primary, util.mb16]}>Browse by Theme</Text>
          }
        />
      </View>
    </AppShell>
  );
}
