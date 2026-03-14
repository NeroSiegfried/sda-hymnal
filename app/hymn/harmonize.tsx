/**
 * Nova Harmonizer Screen
 *
 * The user enters a soprano melody (manually or from an existing hymn),
 * picks key/time/tempo, and Amazon Nova generates the other 3 voice parts.
 * The result is previewed with SheetMusicView and full SATB playback,
 * and can be saved as a new custom hymn.
 */

import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { useCustomHymns } from '../../src/store/customHymns';
import { Note, Hymn, VoicePart } from '../../src/types';
import { harmonizeMelody, analyzeMusic, HarmonyResult } from '../../src/services/harmonizer';
import { useAws } from '../../src/store/aws';
import { createHymnAudioEngine, HymnAudioEngine } from '../../src/audio/engine';
import SheetMusicView from '../../src/components/SheetMusicView';
import VoicePartSelector from '../../src/components/VoicePartSelector';
import PlaybackControls from '../../src/components/PlaybackControls';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const KEY_OPTIONS = ['C', 'G', 'D', 'A', 'E', 'B', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb'];
const TIME_SIG_OPTIONS = ['4/4', '3/4', '2/4', '6/8', '3/2'];
const STYLE_OPTIONS: { key: string; label: string }[] = [
  { key: 'hymnal', label: '⛪ Hymnal' },
  { key: 'chorale', label: '🎵 Chorale' },
  { key: 'classical', label: '🎻 Classical' },
  { key: 'gospel', label: '🎤 Gospel' },
];

const EXAMPLE_MELODIES: { label: string; melody: string; key: string; time: string }[] = [
  {
    label: 'Amazing Grace (first phrase)',
    melody: 'G3.1 | C4.2 E4.0.5 C4.0.5 E4.2 D4.1 | C4.2 A3.1 G3.2 G3.1',
    key: 'C',
    time: '3/4',
  },
  {
    label: 'Joy to the World (first phrase)',
    melody: 'C5.2 B4.1.5 A4.0.5 G4.2 F4.1 | E4.2 D4.1 C4.2 R.1',
    key: 'C',
    time: '4/4',
  },
  {
    label: 'Simple hymn phrase in G',
    melody: 'G4.1 A4.1 B4.1 G4.1 | A4.1 B4.1 C5.1 A4.1 | B4.2 A4.2 | G4.4',
    key: 'G',
    time: '4/4',
  },
];

/* ═══════════════════════════════════════════════════════════════
   NOTE PARSER (shared with scan.tsx)
   ═══════════════════════════════════════════════════════════════ */

const MIDI_NOTE_MAP: Record<string, number> = {
  'C2': 36, 'D2': 38, 'E2': 40, 'F2': 41, 'G2': 43, 'A2': 45, 'B2': 47,
  'C3': 48, 'D3': 50, 'E3': 52, 'F3': 53, 'G3': 55, 'A3': 57, 'B3': 59,
  'C4': 60, 'D4': 62, 'E4': 64, 'F4': 65, 'G4': 67, 'A4': 69, 'B4': 71,
  'C5': 72, 'D5': 74, 'E5': 76, 'F5': 77, 'G5': 79, 'A5': 81, 'B5': 83,
  'C#2': 37, 'D#2': 39, 'F#2': 42, 'G#2': 44, 'A#2': 46,
  'C#3': 49, 'D#3': 51, 'F#3': 54, 'G#3': 56, 'A#3': 58,
  'C#4': 61, 'D#4': 63, 'F#4': 66, 'G#4': 68, 'A#4': 70,
  'C#5': 73, 'D#5': 75, 'F#5': 78, 'G#5': 80, 'A#5': 82,
  'Db2': 37, 'Eb2': 39, 'Gb2': 42, 'Ab2': 44, 'Bb2': 46,
  'Db3': 49, 'Eb3': 51, 'Gb3': 54, 'Ab3': 56, 'Bb3': 58,
  'Db4': 61, 'Eb4': 63, 'Gb4': 66, 'Ab4': 68, 'Bb4': 70,
  'Db5': 73, 'Eb5': 75, 'Gb5': 78, 'Ab5': 80, 'Bb5': 82,
  'R': 0, 'rest': 0, 'REST': 0,
};

function parseNoteLine(text: string): Note[] {
  if (!text.trim()) return [];
  const notes: Note[] = [];
  const tokens = text.trim().split(/\s+/);
  let newBar = false;
  for (const token of tokens) {
    if (token === '|') { newBar = true; continue; }
    const hasTie = token.endsWith('~');
    const clean = hasTie ? token.slice(0, -1) : token;
    const parts = clean.split(/[./]/);
    if (parts.length < 2) continue;
    const pitchStr = parts[0];
    const durationStr = parts.slice(1).join('.');
    const midi = MIDI_NOTE_MAP[pitchStr] ?? MIDI_NOTE_MAP[pitchStr.toUpperCase()] ?? 0;
    const duration = parseFloat(durationStr);
    if (isNaN(duration) || duration <= 0) continue;
    const isRest = pitchStr.toUpperCase() === 'R' || midi === 0;
    const note: Note = { midi: isRest ? 0 : midi, duration, isRest, barBefore: newBar ? true : undefined };
    if (hasTie) note.tieToNext = true;
    notes.push(note);
    newBar = false;
  }
  return notes;
}

/* ═══════════════════════════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function HarmonizeScreen() {
  const router = useRouter();
  const { addHymn } = useCustomHymns();

  // Input state
  const [melody, setMelody] = useState('');
  const [title, setTitle] = useState('');
  const [keySignature, setKeySignature] = useState('C');
  const [timeSignature, setTimeSignature] = useState('4/4');
  const [tempo, setTempo] = useState('100');
  const [style, setStyle] = useState<string>('hymnal');

  // Harmonization result
  const [result, setResult] = useState<HarmonyResult | null>(null);
  const [isHarmonizing, setIsHarmonizing] = useState(false);
  const [analysis, setAnalysis] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Playback
  const [activeParts, setActiveParts] = useState<Record<VoicePart, boolean>>({
    soprano: true, alto: true, tenor: true, bass: true,
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const engineRef = useRef<HymnAudioEngine | null>(null);

  const { isConfigured: configured } = useAws();

  // Build the preview hymn from result
  const previewHymn = useMemo<Hymn | null>(() => {
    if (!result) return null;
    const sopranoNotes = parseNoteLine(result.soprano);
    const altoNotes = parseNoteLine(result.alto);
    const tenorNotes = parseNoteLine(result.tenor);
    const bassNotes = parseNoteLine(result.bass);

    if (sopranoNotes.length === 0) return null;

    return {
      number: 0,
      title: title || 'Nova Harmony',
      timeSignature,
      keySignature,
      tempo: parseInt(tempo, 10) || 100,
      verses: [],
      sectionIds: [],
      voiceParts: {
        soprano: { notes: sopranoNotes },
        alto: { notes: altoNotes },
        tenor: { notes: tenorNotes },
        bass: { notes: bassNotes },
      },
    };
  }, [result, title, keySignature, timeSignature, tempo]);

  // Audio engine
  useEffect(() => {
    const engine = createHymnAudioEngine();
    engineRef.current = engine;
    engine.onStatusUpdate((pos, playing) => {
      setPositionMs(pos);
      setIsPlaying(playing);
    });
    return () => { engine.unload(); };
  }, []);

  // Re-prepare audio when result or active parts change
  useEffect(() => {
    if (!previewHymn || !engineRef.current) return;
    const hasActive = Object.values(activeParts).some(v => v);
    if (!hasActive) return;

    setIsLoadingAudio(true);
    engineRef.current.prepare(previewHymn.voiceParts, activeParts, previewHymn.tempo)
      .then(() => {
        setDurationMs(engineRef.current!.getDurationMs());
      })
      .catch(e => console.warn('Audio prep failed:', e))
      .finally(() => setIsLoadingAudio(false));
  }, [previewHymn, activeParts]);

  const handleHarmonize = useCallback(async () => {
    if (!melody.trim()) {
      Alert.alert('No Melody', 'Please enter a soprano melody to harmonize.');
      return;
    }
    if (!configured) {
      Alert.alert(
        'AWS Not Configured',
        'Go to the Create tab → "AWS Settings" to enter your AWS credentials.'
      );
      return;
    }

    setIsHarmonizing(true);
    setResult(null);
    setAnalysis('');
    try {
      const harmony = await harmonizeMelody({
        melody: melody.trim(),
        keySignature,
        timeSignature,
        tempo: parseInt(tempo, 10) || 100,
        style: style as any,
      });
      setResult(harmony);

      if (harmony.confidence < 0.4) {
        Alert.alert(
          'Low Confidence',
          `Nova's confidence in this harmonization is ${Math.round(harmony.confidence * 100)}%. ` +
          'The voice parts may have issues. Try simplifying the melody or adjusting the key.'
        );
      }
    } catch (e: any) {
      Alert.alert('Harmonization Failed', e.message || 'An error occurred.');
    } finally {
      setIsHarmonizing(false);
    }
  }, [melody, keySignature, timeSignature, tempo, style, configured]);

  const handleAnalyze = useCallback(async () => {
    if (!result) return;
    setIsAnalyzing(true);
    try {
      const text = await analyzeMusic({
        soprano: result.soprano,
        alto: result.alto,
        tenor: result.tenor,
        bass: result.bass,
        keySignature,
        timeSignature,
      });
      setAnalysis(text);
    } catch (e: any) {
      Alert.alert('Analysis Failed', e.message || 'An error occurred.');
    } finally {
      setIsAnalyzing(false);
    }
  }, [result, keySignature, timeSignature]);

  const handlePlayPause = async () => {
    if (!engineRef.current) return;
    if (isPlaying) {
      await engineRef.current.pause();
    } else {
      await engineRef.current.play();
    }
  };

  const handleStop = async () => {
    if (!engineRef.current) return;
    await engineRef.current.stop();
    setIsPlaying(false);
    setPositionMs(0);
  };

  const togglePart = (part: VoicePart) => {
    setActiveParts(prev => ({ ...prev, [part]: !prev[part] }));
    if (isPlaying) {
      engineRef.current?.stop();
      setIsPlaying(false);
    }
  };

  const handleSave = useCallback(async () => {
    if (!previewHymn) return;

    const hymnTitle = title.trim() || 'Nova Harmony';
    try {
      const number = await addHymn({
        ...previewHymn,
        title: hymnTitle,
      });
      Alert.alert(
        'Saved!',
        `"${hymnTitle}" saved as custom hymn #${number}.`,
        [
          { text: 'View Hymn', onPress: () => router.push(`/hymn/${number}`) },
          { text: 'OK' },
        ]
      );
    } catch (e: any) {
      Alert.alert('Save Failed', e.message || 'Could not save hymn.');
    }
  }, [previewHymn, title, addHymn, router]);

  const loadExample = (ex: typeof EXAMPLE_MELODIES[0]) => {
    setMelody(ex.melody);
    setKeySignature(ex.key);
    setTimeSignature(ex.time);
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: '🎵 Nova Harmonizer',
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.canGoBack() ? router.back() : router.replace('/')}
              style={{ paddingLeft: 8, paddingRight: 16 }}
            >
              <Ionicons name="arrow-back" size={24} color={Colors.textLight} />
            </TouchableOpacity>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hero */}
          <View style={styles.hero}>
            <Text style={styles.heroTitle}>Nova Harmonizer</Text>
            <Text style={styles.heroSubtitle}>
              Enter a melody and Amazon Nova will compose{'\n'}a full 4-part SATB harmony
            </Text>
            {!configured && (
              <View style={styles.warningBox}>
                <Ionicons name="warning" size={18} color={Colors.warning} />
                <Text style={styles.warningText}>
                  AWS credentials not configured. Go to Create tab → AWS Settings.
                </Text>
              </View>
            )}
          </View>

          {/* Example Melodies */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Try an Example</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {EXAMPLE_MELODIES.map((ex, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.exampleChip}
                  onPress={() => loadExample(ex)}
                >
                  <Ionicons name="musical-note" size={14} color={Colors.accent} />
                  <Text style={styles.exampleChipText}>{ex.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Title */}
          <View style={styles.section}>
            <Text style={styles.label}>Title (optional)</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="My Hymn"
              placeholderTextColor={Colors.textMuted}
            />
          </View>

          {/* Key / Time / Tempo Row */}
          <View style={styles.row}>
            <View style={styles.rowItem}>
              <Text style={styles.label}>Key</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chipRow}>
                  {KEY_OPTIONS.map(k => (
                    <TouchableOpacity
                      key={k}
                      style={[styles.chip, keySignature === k && styles.chipActive]}
                      onPress={() => setKeySignature(k)}
                    >
                      <Text style={[styles.chipText, keySignature === k && styles.chipTextActive]}>{k}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.rowItem}>
              <Text style={styles.label}>Time Signature</Text>
              <View style={styles.chipRow}>
                {TIME_SIG_OPTIONS.map(ts => (
                  <TouchableOpacity
                    key={ts}
                    style={[styles.chip, timeSignature === ts && styles.chipActive]}
                    onPress={() => setTimeSignature(ts)}
                  >
                    <Text style={[styles.chipText, timeSignature === ts && styles.chipTextActive]}>{ts}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={[styles.rowItem, { flex: 0.5 }]}>
              <Text style={styles.label}>Tempo</Text>
              <TextInput
                style={styles.input}
                value={tempo}
                onChangeText={setTempo}
                keyboardType="numeric"
                placeholder="100"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>

          {/* Style */}
          <View style={styles.section}>
            <Text style={styles.label}>Harmony Style</Text>
            <View style={styles.chipRow}>
              {STYLE_OPTIONS.map(s => (
                <TouchableOpacity
                  key={s.key}
                  style={[styles.chip, style === s.key && styles.chipActive]}
                  onPress={() => setStyle(s.key)}
                >
                  <Text style={[styles.chipText, style === s.key && styles.chipTextActive]}>{s.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Melody Input */}
          <View style={styles.section}>
            <Text style={styles.label}>Soprano Melody</Text>
            <Text style={styles.helpText}>
              Format: PitchName.Duration (e.g. C4.1 D4.0.5 E4.2){'\n'}
              Use | for barlines, R for rests, ~ for ties
            </Text>
            <TextInput
              style={[styles.input, styles.melodyInput]}
              value={melody}
              onChangeText={setMelody}
              placeholder="C4.1 E4.1 G4.1 C5.1 | B4.1 G4.1 E4.1 C4.1"
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={4}
            />
          </View>

          {/* Harmonize Button */}
          <TouchableOpacity
            style={[styles.harmonizeBtn, (!configured || isHarmonizing) && styles.harmonizeBtnDisabled]}
            onPress={handleHarmonize}
            disabled={!configured || isHarmonizing}
          >
            {isHarmonizing ? (
              <ActivityIndicator color={Colors.textLight} />
            ) : (
              <Ionicons name="sparkles" size={20} color={Colors.textLight} />
            )}
            <Text style={styles.harmonizeBtnText}>
              {isHarmonizing ? 'Harmonizing with Nova...' : 'Harmonize with Amazon Nova'}
            </Text>
          </TouchableOpacity>

          {/* ─── RESULT ─── */}
          {result && (
            <View style={styles.resultSection}>
              <View style={styles.resultHeader}>
                <Text style={styles.resultTitle}>🎶 Harmony Generated</Text>
                <View style={styles.confidenceBadge}>
                  <Text style={styles.confidenceText}>
                    {Math.round(result.confidence * 100)}% confidence
                  </Text>
                </View>
              </View>

              {/* Chord Analysis */}
              {result.analysis ? (
                <View style={styles.analysisBox}>
                  <Text style={styles.analysisLabel}>Chord Progression</Text>
                  <Text style={styles.analysisText}>{result.analysis}</Text>
                </View>
              ) : null}

              {/* Voice Part Strings (editable) */}
              {(['soprano', 'alto', 'tenor', 'bass'] as const).map(part => (
                <View key={part} style={styles.partBox}>
                  <View style={styles.partHeader}>
                    <View style={[styles.partDot, { backgroundColor: Colors[part] }]} />
                    <Text style={[styles.partLabel, { color: Colors[part] }]}>
                      {part.charAt(0).toUpperCase() + part.slice(1)}
                    </Text>
                  </View>
                  <TextInput
                    style={[styles.partInput, { borderColor: Colors[part] + '40' }]}
                    value={result[part]}
                    onChangeText={text => setResult(prev => prev ? { ...prev, [part]: text } : prev)}
                    multiline
                    numberOfLines={2}
                  />
                </View>
              ))}

              {/* Sheet Music Preview */}
              {previewHymn && (
                <View style={styles.previewCard}>
                  <Text style={styles.previewTitle}>Score Preview</Text>
                  <SheetMusicView
                    hymn={previewHymn}
                    activeParts={activeParts}
                    currentBeat={positionMs}
                  />
                </View>
              )}

              {/* Playback Controls */}
              <View style={styles.playbackArea}>
                <VoicePartSelector activeParts={activeParts} onToggle={togglePart} />
                <PlaybackControls
                  isPlaying={isPlaying}
                  isLoading={isLoadingAudio}
                  positionMs={positionMs}
                  durationMs={durationMs}
                  onPlayPause={handlePlayPause}
                  onStop={handleStop}
                />
              </View>

              {/* AI Music Analysis */}
              <TouchableOpacity
                style={[styles.analyzeBtn, isAnalyzing && styles.analyzeBtnDisabled]}
                onPress={handleAnalyze}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? (
                  <ActivityIndicator color={Colors.accent} size="small" />
                ) : (
                  <Ionicons name="school" size={18} color={Colors.accent} />
                )}
                <Text style={styles.analyzeBtnText}>
                  {isAnalyzing ? 'Analyzing...' : 'Get Music Theory Analysis'}
                </Text>
              </TouchableOpacity>

              {analysis ? (
                <View style={styles.analysisDetailBox}>
                  <Text style={styles.analysisDetailTitle}>🎓 Music Theory Analysis</Text>
                  <Text style={styles.analysisDetailText}>{analysis}</Text>
                </View>
              ) : null}

              {/* Save Button */}
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Ionicons name="save" size={20} color={Colors.textLight} />
                <Text style={styles.saveBtnText}>Save as Custom Hymn</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={{ height: 60 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════════════ */

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  contentContainer: {
    padding: Spacing.lg,
  },

  /* Hero */
  hero: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  heroTitle: {
    fontSize: FontSize.hero,
    fontWeight: '800',
    color: Colors.primary,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.sm,
    lineHeight: 20,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.warning + '15',
    borderColor: Colors.warning + '40',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginTop: Spacing.md,
    gap: 8,
  },
  warningText: {
    fontSize: FontSize.sm,
    color: Colors.warning,
    flex: 1,
  },

  /* Sections */
  section: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  helpText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginBottom: 6,
    lineHeight: 16,
  },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  melodyInput: {
    minHeight: 80,
    textAlignVertical: 'top',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: FontSize.sm,
  },

  /* Chips */
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  rowItem: {
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: FontSize.sm,
    color: Colors.text,
    fontWeight: '500',
  },
  chipTextActive: {
    color: Colors.textLight,
  },

  /* Example chips */
  exampleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.accent + '12',
    borderWidth: 1,
    borderColor: Colors.accent + '30',
    marginRight: 8,
    gap: 6,
  },
  exampleChipText: {
    fontSize: FontSize.sm,
    color: Colors.accent,
    fontWeight: '500',
  },

  /* Harmonize button */
  harmonizeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    gap: 10,
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
    elevation: 3,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  harmonizeBtnDisabled: {
    opacity: 0.6,
  },
  harmonizeBtnText: {
    color: Colors.textLight,
    fontSize: FontSize.lg,
    fontWeight: '700',
  },

  /* Result */
  resultSection: {
    marginTop: Spacing.md,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  resultTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  confidenceBadge: {
    backgroundColor: Colors.success + '20',
    borderRadius: BorderRadius.round,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  confidenceText: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.success,
  },

  /* Analysis box */
  analysisBox: {
    backgroundColor: Colors.primary + '08',
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  analysisLabel: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 2,
  },
  analysisText: {
    fontSize: FontSize.sm,
    color: Colors.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },

  /* Part boxes */
  partBox: {
    marginBottom: Spacing.sm,
  },
  partHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  partDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  partLabel: {
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  partInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    fontSize: FontSize.xs,
    color: Colors.text,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },

  /* Preview */
  previewCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginVertical: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  previewTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },

  /* Playback */
  playbackArea: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },

  /* Analyze button */
  analyzeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.accent,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.sm,
    gap: 8,
    marginBottom: Spacing.md,
  },
  analyzeBtnDisabled: {
    opacity: 0.6,
  },
  analyzeBtnText: {
    color: Colors.accent,
    fontSize: FontSize.md,
    fontWeight: '600',
  },

  /* Analysis detail */
  analysisDetailBox: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.accent + '30',
    marginBottom: Spacing.lg,
  },
  analysisDetailTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  analysisDetailText: {
    fontSize: FontSize.sm,
    color: Colors.text,
    lineHeight: 22,
  },

  /* Save */
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.success,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    gap: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  saveBtnText: {
    color: Colors.textLight,
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
});
