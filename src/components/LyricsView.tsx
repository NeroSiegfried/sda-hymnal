import { View, Text, StyleSheet } from 'react-native';
import { Hymn } from '../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';

interface Props {
  hymn: Hymn;
}

export default function LyricsView({ hymn }: Props) {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>
          #{hymn.number} — {hymn.title}
        </Text>
        {hymn.author && <Text style={styles.author}>{hymn.author}</Text>}
        {hymn.composer && (
          <Text style={styles.composer}>Music: {hymn.composer}</Text>
        )}
        {hymn.tuneName && (
          <Text style={styles.tuneName}>{hymn.tuneName}</Text>
        )}
      </View>

      {/* Verses */}
      {hymn.verses.map(verse => (
        <View key={verse.number} style={styles.verse}>
          <View style={styles.verseHeader}>
            <View style={styles.verseNumberBadge}>
              <Text style={styles.verseNumberText}>{verse.number}</Text>
            </View>
          </View>
          <View style={styles.verseLines}>
            {verse.lines.map((line, lineIdx) => (
              <Text key={lineIdx} style={styles.lyricLine}>
                {line}
              </Text>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: Spacing.lg,
  },
  header: {
    marginBottom: Spacing.lg,
    alignItems: 'center',
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.primary,
    textAlign: 'center',
  },
  author: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  composer: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  tuneName: {
    fontSize: FontSize.sm,
    color: Colors.accent,
    fontWeight: '600',
    marginTop: 2,
  },
  verse: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  verseHeader: {
    marginBottom: Spacing.sm,
  },
  verseNumberBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  verseNumberText: {
    color: Colors.textLight,
    fontWeight: '700',
    fontSize: FontSize.sm,
  },
  verseLines: {
    paddingLeft: Spacing.xs,
  },
  lyricLine: {
    fontSize: FontSize.xl,
    color: Colors.text,
    lineHeight: 32,
    fontFamily: undefined, // Will use system serif on device
  },
});
