import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { useAuth } from '../../src/store/auth';
import { useSuggestions } from '../../src/store/suggestions';
import { useCustomHymns } from '../../src/store/customHymns';
import { SuggestionStatus } from '../../src/types';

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
    // Pending first, then by score, then by date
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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Community</Text>
            <Text style={styles.subtitle}>
              Suggested hymns from the community
            </Text>
          </View>
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={() => router.push('/auth')}
          >
            <Ionicons
              name={user ? 'person-circle' : 'person-circle-outline'}
              size={28}
              color={user ? Colors.accent : Colors.textMuted}
            />
            {user && isPowerUser && (
              <View style={styles.powerBadge}>
                <Ionicons name="star" size={8} color={Colors.textLight} />
              </View>
            )}
          </TouchableOpacity>
        </View>
        {user && (
          <Text style={styles.userInfo}>
            Signed in as {user.displayName} {isPowerUser ? '⭐' : ''}
          </Text>
        )}
      </View>

      {sortedSuggestions.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="chatbubbles-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.emptyText}>No suggestions yet</Text>
          <Text style={styles.emptySubtext}>
            Create a hymn and suggest it to the community!
          </Text>
        </View>
      )}

      {sortedSuggestions.map((s) => {
        const userVote = user ? getUserVote(s.id, user.id) : null;
        return (
          <View key={s.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle} numberOfLines={1}>{s.hymn.title || 'Untitled'}</Text>
                <Text style={styles.cardMeta}>
                  by {s.submittedByName} • {s.hymn.keySignature} • {s.hymn.timeSignature}
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[s.status] + '20', borderColor: STATUS_COLORS[s.status] }]}>
                <Text style={[styles.statusText, { color: STATUS_COLORS[s.status] }]}>{STATUS_LABELS[s.status]}</Text>
              </View>
            </View>

            {/* Voting */}
            <View style={styles.voteRow}>
              <TouchableOpacity
                style={[styles.voteBtn, userVote === 'up' && styles.voteBtnActive]}
                onPress={() => handleVote(s.id, 'up')}
              >
                <Ionicons
                  name={userVote === 'up' ? 'arrow-up-circle' : 'arrow-up-circle-outline'}
                  size={22}
                  color={userVote === 'up' ? Colors.success : Colors.textMuted}
                />
                <Text style={[styles.voteCount, userVote === 'up' && { color: Colors.success }]}>
                  {s.upvotes.length}
                </Text>
              </TouchableOpacity>

              <Text style={[styles.scoreText, { color: s.score > 0 ? Colors.success : s.score < 0 ? Colors.error : Colors.textMuted }]}>
                {s.score > 0 ? '+' : ''}{s.score}
              </Text>

              <TouchableOpacity
                style={[styles.voteBtn, userVote === 'down' && styles.voteBtnActiveDown]}
                onPress={() => handleVote(s.id, 'down')}
              >
                <Ionicons
                  name={userVote === 'down' ? 'arrow-down-circle' : 'arrow-down-circle-outline'}
                  size={22}
                  color={userVote === 'down' ? Colors.error : Colors.textMuted}
                />
                <Text style={[styles.voteCount, userVote === 'down' && { color: Colors.error }]}>
                  {s.downvotes.length}
                </Text>
              </TouchableOpacity>

              <View style={{ flex: 1 }} />

              <Text style={styles.dateText}>
                {new Date(s.submittedAt).toLocaleDateString()}
              </Text>
            </View>

            {/* Power user actions */}
            {isPowerUser && s.status === 'pending' && (
              <View style={styles.reviewRow}>
                <TouchableOpacity
                  style={[styles.reviewBtn, { backgroundColor: Colors.success + '20', borderColor: Colors.success }]}
                  onPress={() => handleApprove(s.id)}
                >
                  <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                  <Text style={[styles.reviewBtnText, { color: Colors.success }]}>Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.reviewBtn, { backgroundColor: Colors.error + '20', borderColor: Colors.error }]}
                  onPress={() => handleReject(s.id)}
                >
                  <Ionicons name="close-circle" size={16} color={Colors.error} />
                  <Text style={[styles.reviewBtnText, { color: Colors.error }]}>Reject</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Review note */}
            {s.reviewNote && (
              <View style={styles.reviewNoteBox}>
                <Ionicons name="chatbubble-outline" size={14} color={Colors.textSecondary} />
                <Text style={styles.reviewNoteText}>{s.reviewNote}</Text>
              </View>
            )}
          </View>
        );
      })}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, paddingBottom: Spacing.xl },
  header: { marginBottom: Spacing.lg },
  headerTop: { flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text },
  subtitle: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: Spacing.xs },
  profileBtn: { padding: 4 },
  powerBadge: {
    position: 'absolute', top: 0, right: 0,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: Colors.accent, justifyContent: 'center', alignItems: 'center',
  },
  userInfo: { fontSize: FontSize.sm, color: Colors.accent, marginTop: 4 },
  emptyState: { alignItems: 'center', paddingVertical: Spacing.xl * 2, gap: Spacing.sm },
  emptyText: { fontSize: FontSize.lg, fontWeight: '600', color: Colors.textSecondary },
  emptySubtext: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center' },
  card: {
    backgroundColor: Colors.surface, borderRadius: BorderRadius.lg,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, marginBottom: Spacing.sm },
  cardTitle: { fontSize: FontSize.lg, fontWeight: '600', color: Colors.text },
  cardMeta: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  statusText: { fontSize: FontSize.xs, fontWeight: '600' },
  voteRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  voteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: 4, paddingHorizontal: 8,
    borderRadius: BorderRadius.md,
  },
  voteBtnActive: { backgroundColor: Colors.success + '15' },
  voteBtnActiveDown: { backgroundColor: Colors.error + '15' },
  voteCount: { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: '600' },
  scoreText: { fontSize: FontSize.lg, fontWeight: '700', minWidth: 30, textAlign: 'center' },
  dateText: { fontSize: FontSize.xs, color: Colors.textMuted },
  reviewRow: {
    flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm,
    paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border,
  },
  reviewBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: Spacing.sm, borderRadius: BorderRadius.md, borderWidth: 1,
  },
  reviewBtnText: { fontSize: FontSize.sm, fontWeight: '600' },
  reviewNoteBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    marginTop: Spacing.sm, padding: Spacing.sm,
    backgroundColor: Colors.surfaceAlt, borderRadius: BorderRadius.md,
  },
  reviewNoteText: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary },
});
