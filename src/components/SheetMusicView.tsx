import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Line, Rect, Circle, G, Text as SvgText } from 'react-native-svg';
import { Hymn, VoicePart, Note } from '../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const STAFF_WIDTH = SCREEN_WIDTH - Spacing.md * 4;
const STAFF_HEIGHT = 200;
const LINE_SPACING = 10;
const NOTE_RADIUS = 5;
const NOTES_PER_LINE = 12;

const VOICE_COLORS: Record<VoicePart, string> = {
  soprano: Colors.soprano,
  alto: Colors.alto,
  tenor: Colors.tenor,
  bass: Colors.bass,
};

/**
 * Maps a MIDI number to a vertical position on the staff.
 * This is a simplified mapping — treble clef centered around B4 (71).
 */
function midiToStaffY(midi: number, clef: 'treble' | 'bass'): number {
  if (clef === 'treble') {
    // Middle line = B4 (71)
    const refMidi = 71;
    const refY = 50; // middle of staff area
    // Each step = half a LINE_SPACING
    const steps = midi - refMidi;
    return refY - steps * (LINE_SPACING / 2);
  } else {
    // Bass clef: middle line = D3 (50)
    const refMidi = 50;
    const refY = 50;
    const steps = midi - refMidi;
    return refY - steps * (LINE_SPACING / 2);
  }
}

interface Props {
  hymn: Hymn;
  activeParts: Record<VoicePart, boolean>;
  currentBeat: number; // position in ms for highlight
}

export default function SheetMusicView({ hymn, activeParts, currentBeat }: Props) {
  // We render a simplified staff-like display showing the notes for each active voice part

  // Calculate total beats
  const totalBeats = hymn.voiceParts.soprano.notes.reduce(
    (sum, n) => sum + n.duration,
    0
  );

  // Chunk notes into "measures" for visual display
  const beatsPerLine = NOTES_PER_LINE;
  const numLines = Math.ceil(totalBeats / beatsPerLine);

  return (
    <View style={styles.container}>
      {/* Header info */}
      <View style={styles.header}>
        <Text style={styles.title}>
          #{hymn.number} — {hymn.title}
        </Text>
        <View style={styles.metaRow}>
          {hymn.tuneName && (
            <Text style={styles.meta}>Tune: {hymn.tuneName}</Text>
          )}
          <Text style={styles.meta}>
            Key: {hymn.keySignature} • Time: {hymn.timeSignature} • ♩= {hymn.tempo}
          </Text>
        </View>
        {hymn.composer && (
          <Text style={styles.composer}>{hymn.composer}</Text>
        )}
      </View>

      {/* Staff display - Treble (Soprano & Alto) */}
      <View style={styles.staffSection}>
        <Text style={styles.clefLabel}>Treble (S/A)</Text>
        <View style={styles.staffContainer}>
          <Svg
            width={STAFF_WIDTH}
            height={100}
            viewBox={`0 0 ${STAFF_WIDTH} 100`}
          >
            {/* Staff lines */}
            {[0, 1, 2, 3, 4].map(i => (
              <Line
                key={`treble-line-${i}`}
                x1={0}
                y1={30 + i * LINE_SPACING}
                x2={STAFF_WIDTH}
                y2={30 + i * LINE_SPACING}
                stroke={Colors.staff}
                strokeWidth={1}
              />
            ))}

            {/* Soprano notes */}
            {activeParts.soprano &&
              renderNotes(hymn.voiceParts.soprano.notes, 'treble', VOICE_COLORS.soprano, STAFF_WIDTH)}

            {/* Alto notes */}
            {activeParts.alto &&
              renderNotes(hymn.voiceParts.alto.notes, 'treble', VOICE_COLORS.alto, STAFF_WIDTH)}
          </Svg>
        </View>
      </View>

      {/* Staff display - Bass (Tenor & Bass) */}
      <View style={styles.staffSection}>
        <Text style={styles.clefLabel}>Bass (T/B)</Text>
        <View style={styles.staffContainer}>
          <Svg
            width={STAFF_WIDTH}
            height={100}
            viewBox={`0 0 ${STAFF_WIDTH} 100`}
          >
            {/* Staff lines */}
            {[0, 1, 2, 3, 4].map(i => (
              <Line
                key={`bass-line-${i}`}
                x1={0}
                y1={30 + i * LINE_SPACING}
                x2={STAFF_WIDTH}
                y2={30 + i * LINE_SPACING}
                stroke={Colors.staff}
                strokeWidth={1}
              />
            ))}

            {/* Tenor notes */}
            {activeParts.tenor &&
              renderNotes(hymn.voiceParts.tenor.notes, 'bass', VOICE_COLORS.tenor, STAFF_WIDTH)}

            {/* Bass notes */}
            {activeParts.bass &&
              renderNotes(hymn.voiceParts.bass.notes, 'bass', VOICE_COLORS.bass, STAFF_WIDTH)}
          </Svg>
        </View>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        {(['soprano', 'alto', 'tenor', 'bass'] as VoicePart[]).map(part => (
          <View
            key={part}
            style={[
              styles.legendItem,
              !activeParts[part] && styles.legendItemInactive,
            ]}
          >
            <View style={[styles.legendDot, { backgroundColor: VOICE_COLORS[part] }]} />
            <Text
              style={[
                styles.legendText,
                !activeParts[part] && styles.legendTextInactive,
              ]}
            >
              {part.charAt(0).toUpperCase() + part.slice(1)}
            </Text>
          </View>
        ))}
      </View>

      {/* Lyrics below staff */}
      <View style={styles.lyricsBelow}>
        {hymn.verses.map(verse => (
          <View key={verse.number} style={styles.verseCompact}>
            <Text style={styles.verseNum}>{verse.number}.</Text>
            <Text style={styles.verseLyrics}>
              {verse.lines.join(' ')}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Render note dots on a staff */
function renderNotes(
  notes: Note[],
  clef: 'treble' | 'bass',
  color: string,
  staffWidth: number
) {
  const totalBeats = notes.reduce((sum, n) => sum + n.duration, 0);
  const pxPerBeat = (staffWidth - 40) / Math.min(totalBeats, 30);
  let x = 20;

  return notes.map((note, i) => {
    const noteX = x;
    x += note.duration * pxPerBeat;

    if (note.isRest || note.midi === 0) {
      return null;
    }

    const y = 30 + midiToStaffY(note.midi, clef);
    // Clamp Y to visible area
    const clampedY = Math.max(10, Math.min(90, y));

    return (
      <Circle
        key={`${clef}-${color}-${i}`}
        cx={noteX}
        cy={clampedY}
        r={NOTE_RADIUS}
        fill={color}
        opacity={0.85}
      />
    );
  });
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: Spacing.lg,
  },
  header: {
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.primary,
  },
  metaRow: {
    marginTop: Spacing.xs,
  },
  meta: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  composer: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 2,
  },
  staffSection: {
    marginBottom: Spacing.md,
  },
  clefLabel: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  staffContainer: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xs,
    overflow: 'hidden',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendItemInactive: {
    opacity: 0.4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  legendTextInactive: {
    textDecorationLine: 'line-through',
  },
  lyricsBelow: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: Spacing.md,
  },
  verseCompact: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  verseNum: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.primary,
    width: 24,
  },
  verseLyrics: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
    lineHeight: 22,
  },
});
