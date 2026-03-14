import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import AppShell from '../../src/components/AppShell';
import { useAuth } from '../../src/store/auth';
import { useSuggestions } from '../../src/store/suggestions';
import { useCustomHymns } from '../../src/store/customHymns';
import { SuggestionStatus } from '../../src/types';
import { layout, card, text, badge, row, btn, empty, util } from '../../src/styles';

const STATUS_COLORS: Record<SuggestionStatus, string> = {
  pending: Colors.accent,
  approved: Colors.success,
  rejected: Colors.error,
};

const STATUS_LABELS: Record<SuggestionStatus, string> = {
  pending: 'Pending Review',
  approved: 'Approved',
  rejected: 'Rejected',
};

export default function CommunityTab() {
  const router = useRouter();
  const { user, isPowerUser } = useAuth();
  const { suggestions, vote, removeVote, reviewSuggestion, getUserVote, deleteSuggestion } = useSuggestions();
  const { addHymn } = useCustomHymns();

  const sortedSuggestions = [...suggestions].sort((a, b) => {
    if (a.status === 'pending' && b.status !== 'pending') return -1;
    if (a.status !== 'pending' && b.status === 'pending') return 1;
    if (b.score !== a.score) return b.score - a.score;
    return b.submittedAt - a.submittedAt;
  });

  const handleVote = async (suggestionId: string, direction: 'up' | 'down') => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to vote on suggestions.', [
        { text: 'Cancel' },
        { text: 'Sign In', onPress: () => router.push('/auth') },
      ]);
      return;
    }
    const currentVote = getUserVote(suggestionId, user.id);
    if (currentVote === direction) {
      await removeVote(suggestionId, user.id);
    } else {
      await vote(suggestionId, user.id, direction);
    }
  };

  const handleApprove = async (suggestionId: string) => {
    if (!user) return;
    const suggestion = suggestions.find(s => s.id === suggestionId);
    if (!suggestion) return;
    Alert.alert(
      'Approve Suggestion',
      `Promote "${suggestion.hymn.title}" to the official hymnal?`,
      [
        { text: 'Cancel' },
        {
          text: 'Approve & Add',
          onPress: async () => {
            await reviewSuggestion(suggestionId, 'approved', user.id, 'Approved by power user');
            await addHymn(suggestion.hymn as any);
            Alert.alert('Done', `"${suggestion.hymn.title}" has been added to the hymnal.`);
          },
        },
      ],
    );
  };

  const handleReject = async (suggestionId: string) => {
    if (!user) return;
    Alert.alert('Reject Suggestion', 'Are you sure you want to reject this suggestion?', [
      { text: 'Cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: () => reviewSuggestion(suggestionId, 'rejected', user.id),
      },
    ]);
  };

  return (
    <AppShell>
      <ScrollView style={layout.screen} contentContainerStyle={layout.screenPadding}>
        <View style={util.mb24}>
          <Text style={text.title}>Community</Text>
          <Text style={[text.secondary, util.mt4]}>Suggested hymns from the community</Text>
          {user && (
            <Text style={[text.caption, text.accent, util.mt4]}>
              Signed in as {user.displayName} {isPowerUser ? '⭐' : ''}
            </Text>
          )}
        </View>

        {sortedSuggestions.length === 0 && (
          <View style={empty.container}>
            <Ionicons name="chatbubbles-outline" size={48} color={Colors.textMuted} />
            <Text style={empty.title}>No suggestions yet</Text>
            <Text style={empty.subtitle}>Create a hymn and suggest it to the community!</Text>
          </View>
        )}

        {sortedSuggestions.map((s) => {
          const userVote = user ? getUserVote(s.id, user.id) : null;
          return (
            <View key={s.id} style={[card.base, card.bordered, util.mb8]}>
              {/* Header */}
              <View style={[row.base, row.gap8, util.mb8]}>
                <View style={util.flex1}>
                  <Text style={text.heading} numberOfLines={1}>{s.hymn.title || 'Untitled'}</Text>
                  <Text style={[text.tiny, util.mt4]}>
                    by {s.submittedByName} • {s.hymn.keySignature} • {s.hymn.timeSignature}
                  </Text>
                </View>
                <View style={[badge.status, { backgroundColor: STATUS_COLORS[s.status] + '20', borderColor: STATUS_COLORS[s.status] }]}>
                  <Text style={[text.tiny, text.semibold, { color: STATUS_COLORS[s.status] }]}>{STATUS_LABELS[s.status]}</Text>
                </View>
              </View>

              {/* Voting */}
              <View style={[row.base, row.gap8]}>
                <TouchableOpacity
                  style={[local.voteBtn, userVote === 'up' && { backgroundColor: Colors.success + '15' }]}
                  onPress={() => handleVote(s.id, 'up')}
                >
                  <Ionicons
                    name={userVote === 'up' ? 'arrow-up-circle' : 'arrow-up-circle-outline'}
                    size={22}
                    color={userVote === 'up' ? Colors.success : Colors.textMuted}
                  />
                  <Text style={[text.caption, text.semibold, userVote === 'up' && { color: Colors.success }]}>
                    {s.upvotes.length}
                  </Text>
                </TouchableOpacity>

                <Text style={[local.score, { color: s.score > 0 ? Colors.success : s.score < 0 ? Colors.error : Colors.textMuted }]}>
                  {s.score > 0 ? '+' : ''}{s.score}
                </Text>

                <TouchableOpacity
                  style={[local.voteBtn, userVote === 'down' && { backgroundColor: Colors.error + '15' }]}
                  onPress={() => handleVote(s.id, 'down')}
                >
                  <Ionicons
                    name={userVote === 'down' ? 'arrow-down-circle' : 'arrow-down-circle-outline'}
                    size={22}
                    color={userVote === 'down' ? Colors.error : Colors.textMuted}
                  />
                  <Text style={[text.caption, text.semibold, userVote === 'down' && { color: Colors.error }]}>
                    {s.downvotes.length}
                  </Text>
                </TouchableOpacity>

                <View style={util.spacer} />
                <Text style={text.tiny}>{new Date(s.submittedAt).toLocaleDateString()}</Text>
              </View>

              {/* Power user review actions */}
              {isPowerUser && s.status === 'pending' && (
                <View style={[row.base, row.gap8, local.reviewDivider]}>
                  <TouchableOpacity
                    style={[local.reviewBtn, { backgroundColor: Colors.success + '20', borderColor: Colors.success }]}
                    onPress={() => handleApprove(s.id)}
                  >
                    <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                    <Text style={[text.caption, text.semibold, { color: Colors.success }]}>Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[local.reviewBtn, { backgroundColor: Colors.error + '20', borderColor: Colors.error }]}
                    onPress={() => handleReject(s.id)}
                  >
                    <Ionicons name="close-circle" size={16} color={Colors.error} />
                    <Text style={[text.caption, text.semibold, { color: Colors.error }]}>Reject</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Review note */}
              {s.reviewNote && (
                <View style={[row.base, row.gap6, local.noteBox]}>
                  <Ionicons name="chatbubble-outline" size={14} color={Colors.textSecondary} />
                  <Text style={[text.caption, util.flex1]}>{s.reviewNote}</Text>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </AppShell>
  );
}

/*
 * Styles unique to community voting — not reusable elsewhere.
 */
const local = StyleSheet.create({
  voteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.md,
  },
  score: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    minWidth: 30,
    textAlign: 'center',
  },
  reviewDivider: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  reviewBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  noteBox: {
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: BorderRadius.md,
  },
});
