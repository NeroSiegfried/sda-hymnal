import { useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius, Shadows } from '../constants/theme';
import { VoicePart } from '../types';

const VOICE_PARTS: { key: VoicePart; abbrev: string; color: string }[] = [
  { key: 'soprano', abbrev: 'S', color: Colors.soprano },
  { key: 'alto', abbrev: 'A', color: Colors.alto },
  { key: 'tenor', abbrev: 'T', color: Colors.tenor },
  { key: 'bass', abbrev: 'B', color: Colors.bass },
];

interface Props {
  isPlaying: boolean;
  isLoading: boolean;
  positionMs: number;
  durationMs: number;
  onPlayPause: () => void;
  onStop: () => void;
  activeParts?: Record<VoicePart, boolean>;
  onTogglePart?: (part: VoicePart) => void;
}

function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export default function PlaybackControls({
  isPlaying,
  isLoading,
  positionMs,
  durationMs,
  onPlayPause,
  onStop,
  activeParts,
  onTogglePart,
}: Props) {
  const [showVoices, setShowVoices] = useState(false);
  const progress = durationMs > 0 ? positionMs / durationMs : 0;

  return (
    <View style={styles.container}>
      {/* Collapsible voice selector */}
      {showVoices && activeParts && onTogglePart && (
        <View style={styles.voiceRow}>
          {VOICE_PARTS.map(({ key, abbrev, color }) => {
            const active = activeParts[key];
            return (
              <TouchableOpacity
                key={key}
                style={[
                  styles.voiceChip,
                  active && { backgroundColor: color + '18', borderColor: color },
                ]}
                onPress={() => onTogglePart(key)}
                activeOpacity={0.7}
              >
                <View style={[styles.voiceDot, { backgroundColor: active ? color : Colors.textMuted }]} />
                <Text style={[styles.voiceLabel, active && { color, fontWeight: '700' }]}>{abbrev}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <View style={styles.timeRow}>
          <Text style={styles.timeText}>{formatTime(positionMs)}</Text>
          <Text style={styles.timeText}>{formatTime(durationMs)}</Text>
        </View>
      </View>

      {/* Buttons */}
      <View style={styles.buttonsRow}>
        {/* Voice toggle */}
        {activeParts && onTogglePart && (
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => setShowVoices(!showVoices)}
          >
            <Ionicons
              name={showVoices ? 'people' : 'people-outline'}
              size={20}
              color={showVoices ? Colors.accent : Colors.textSecondary}
            />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.stopButton}
          onPress={onStop}
          disabled={isLoading}
        >
          <Ionicons name="stop" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.playButton}
          onPress={onPlayPause}
          disabled={isLoading}
          activeOpacity={0.7}
        >
          {isLoading ? (
            <ActivityIndicator color={Colors.textLight} size="small" />
          ) : (
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={28}
              color={Colors.textLight}
            />
          )}
        </TouchableOpacity>

        {/* Spacer to balance layout */}
        <View style={styles.stopButton} />
        {activeParts && onTogglePart && <View style={styles.secondaryButton} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: Spacing.xs,
  },
  voiceRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  voiceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.round,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  voiceDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  voiceLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  progressContainer: {
    marginBottom: Spacing.xs,
  },
  progressTrack: {
    height: 3,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: 2,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 3,
  },
  timeText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.md,
  },
  secondaryButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  stopButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  playButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.md,
  },
});
