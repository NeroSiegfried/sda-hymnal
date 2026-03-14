import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VoicePart } from '../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';

const VOICE_PARTS: { key: VoicePart; label: string; abbrev: string; color: string; icon: string }[] = [
  { key: 'soprano', label: 'Soprano', abbrev: 'S', color: Colors.soprano, icon: 'woman' },
  { key: 'alto', label: 'Alto', abbrev: 'A', color: Colors.alto, icon: 'woman-outline' },
  { key: 'tenor', label: 'Tenor', abbrev: 'T', color: Colors.tenor, icon: 'man' },
  { key: 'bass', label: 'Bass', abbrev: 'B', color: Colors.bass, icon: 'man-outline' },
];

interface Props {
  activeParts: Record<VoicePart, boolean>;
  onToggle: (part: VoicePart) => void;
}

export default function VoicePartSelector({ activeParts, onToggle }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Voice Parts</Text>
      <View style={styles.buttonsRow}>
        {VOICE_PARTS.map(({ key, label, abbrev, color }) => {
          const isActive = activeParts[key];
          return (
            <TouchableOpacity
              key={key}
              style={[
                styles.partButton,
                isActive && {
                  borderColor: color,
                  backgroundColor: color + '15',
                },
              ]}
              onPress={() => onToggle(key)}
              activeOpacity={0.7}
            >
              <View style={[styles.accentBar, { backgroundColor: isActive ? color : 'transparent' }]} />
              <Text
                style={[
                  styles.partAbbrev,
                  isActive && { color },
                ]}
              >
                {abbrev}
              </Text>
              <Text
                style={[
                  styles.partLabel,
                  isActive && { color },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  partButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
    position: 'relative',
  },
  accentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    borderTopLeftRadius: BorderRadius.md,
    borderBottomLeftRadius: BorderRadius.md,
  },
  partAbbrev: {
    fontSize: FontSize.lg,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  partLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
