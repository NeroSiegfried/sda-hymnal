import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useRouter, Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { useCustomHymns } from '../../src/store/customHymns';
import { Note, Hymn, VoicePart, EditorTab } from '../../src/types';
import { hymnMap } from '../../src/data/hymns';
import { createHymnAudioEngine, HymnAudioEngine } from '../../src/audio/engine';
import { FourVoiceEditor } from '../../src/components/StaffEditor';
import SheetMusicView from '../../src/components/SheetMusicView';
import VoicePartSelector from '../../src/components/VoicePartSelector';
import PlaybackControls from '../../src/components/PlaybackControls';

const SCREEN_WIDTH = Dimensions.get('window').width;
const KEY_OPTIONS = ['C', 'G', 'D', 'A', 'E', 'B', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb'];
const TIME_SIG_OPTIONS = ['4/4', '3/4', '2/4', '6/8', '9/8', '12/8', '3/2', '2/2', '3/8'];

const MIDI_TO_NAME: Record<number, string> = {};
const MIDI_NOTE_MAP: Record<string, number> = {
  'C2': 36, 'D2': 38, 'E2': 40, 'F2': 41, 'G2': 43, 'A2': 45, 'B2': 47,
  'C3': 48, 'D3': 50, 'E3': 52, 'F3': 53, 'G3': 55, 'A3': 57, 'B3': 59,
  'C4': 60, 'D4': 62, 'E4': 64, 'F4': 65, 'G4': 67, 'A4': 69, 'B4': 71,
  'C5': 72, 'D5': 74, 'E5': 76, 'F5': 77, 'G5': 79, 'A5': 81, 'B5': 83,
};
for (const [name, midi] of Object.entries(MIDI_NOTE_MAP)) {
  if (midi > 0 && !MIDI_TO_NAME[midi]) MIDI_TO_NAME[midi] = name;
}

function notesToText(notes: Note[]): string {
  return notes.map(n => {
    const bar = n.barBefore ? '| ' : '';
    const pitch = n.isRest ? 'R' : (MIDI_TO_NAME[n.midi] || `M${n.midi}`);
    const tie = n.tieToNext ? '~' : '';
    return `${bar}${pitch}.${n.duration}${tie}`;
  }).join(' ');
}

function versesToText(verses: { number: number; lines: string[] }[]): string {
  return verses.map(v => v.lines.join('\n')).join('\n\n');
}

export default function EditScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; clone?: string }>();
  const { getHymn, updateHymn, addHymn } = useCustomHymns();

  const hymnNumber = parseInt(params.id || '0', 10);
  const isClone = params.clone === 'true';
  
  // Source hymn: could be a custom hymn OR an official hymn (for cloning)
  const sourceHymn = getHymn(hymnNumber) || hymnMap.get(hymnNumber);
  const isCustom = !!getHymn(hymnNumber);
  const isEditing = isCustom && !isClone;

  // Editor state
  const [title, setTitle] = useState('');
  const [keySignature, setKeySignature] = useState('C');
  const [timeSignature, setTimeSignature] = useState('4/4');
  const [tempo, setTempo] = useState('100');
  const [lyricsText, setLyricsText] = useState('');
  const [sopranoNotes, setSopranoNotes] = useState<Note[]>([]);
  const [altoNotes, setAltoNotes] = useState<Note[]>([]);
  const [tenorNotes, setTenorNotes] = useState<Note[]>([]);
  const [bassNotes, setBassNotes] = useState<Note[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Tab mode
  const [activeTab, setActiveTab] = useState<EditorTab>('score');
  const hasImage = !!sourceHymn?.sheetMusicImage;

  // Playback state for preview
  const [activeParts, setActiveParts] = useState<Record<VoicePart, boolean>>({
    soprano: true, alto: true, tenor: true, bass: true,
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const engineRef = useRef<HymnAudioEngine | null>(null);

  // Pre-populate from source hymn
  useEffect(() => {
    if (sourceHymn) {
      setTitle(isClone ? `${sourceHymn.title} (Copy)` : sourceHymn.title);
      setKeySignature(sourceHymn.keySignature);
      setTimeSignature(sourceHymn.timeSignature);
      setTempo(String(sourceHymn.tempo));
      setLyricsText(versesToText(sourceHymn.verses));
      setSopranoNotes([...sourceHymn.voiceParts.soprano.notes]);
      setAltoNotes([...sourceHymn.voiceParts.alto.notes]);
      setTenorNotes([...sourceHymn.voiceParts.tenor.notes]);
      setBassNotes([...sourceHymn.voiceParts.bass.notes]);
    }
  }, []);

  // Build preview hymn for SheetMusicView
  const previewHymn = useMemo((): Hymn => ({
    number: isEditing ? hymnNumber : 0,
    title: title || 'Untitled',
    timeSignature,
    keySignature,
    tempo: parseInt(tempo, 10) || 100,
    sectionIds: [],
    verses: lyricsText.split('\n\n').filter(v => v.trim()).map((v, i) => ({
      number: i + 1,
      lines: v.split('\n').filter(l => l.trim()),
    })),
    voiceParts: {
      soprano: { notes: sopranoNotes },
      alto: { notes: altoNotes },
      tenor: { notes: tenorNotes },
      bass: { notes: bassNotes },
    },
  }), [title, timeSignature, keySignature, tempo, lyricsText, sopranoNotes, altoNotes, tenorNotes, bassNotes]);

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

  const prepareAudio = useCallback(async () => {
    if (!engineRef.current) return;
    if (sopranoNotes.length === 0) return;
    const hasActive = Object.values(activeParts).some(v => v);
    if (!hasActive) return;
    setIsLoading(true);
    try {
      await engineRef.current.prepare(previewHymn.voiceParts, activeParts, previewHymn.tempo);
      setDurationMs(engineRef.current.getDurationMs());
    } catch (e) {
      console.warn('Failed to prepare audio:', e);
    } finally {
      setIsLoading(false);
    }
  }, [previewHymn, activeParts]);

  useEffect(() => { prepareAudio(); }, [prepareAudio]);

  const togglePart = (part: VoicePart) => {
    setActiveParts(prev => ({ ...prev, [part]: !prev[part] }));
    if (isPlaying) { engineRef.current?.stop(); setIsPlaying(false); }
  };

  const handlePlayPause = async () => {
    if (!engineRef.current) return;
    if (isPlaying) await engineRef.current.pause();
    else await engineRef.current.play();
  };

  const handleStop = async () => {
    if (!engineRef.current) return;
    await engineRef.current.stop();
    setIsPlaying(false);
    setPositionMs(0);
  };

  const handleSeek = useCallback(async (ms: number) => {
    if (!engineRef.current) return;
    setPositionMs(ms);
    await engineRef.current.seek(ms);
  }, []);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Title', 'Please enter a hymn title.');
      return;
    }
    if (sopranoNotes.length === 0) {
      Alert.alert('Missing Notes', 'At least the soprano part is required.');
      return;
    }

    setIsProcessing(true);
    try {
      const fillWithRests = (notes: Note[], ref: Note[]): Note[] => {
        if (notes.length > 0) return notes;
        return ref.map(n => ({ midi: 0, duration: n.duration, isRest: true, barBefore: n.barBefore }));
      };

      const hymnData: Omit<Hymn, 'number'> = {
        title: title.trim(),
        author: sourceHymn?.author,
        composer: sourceHymn?.composer,
        tuneName: sourceHymn?.tuneName,
        timeSignature,
        keySignature,
        tempo: parseInt(tempo, 10) || 100,
        sectionIds: sourceHymn?.sectionIds || [],
        verses: lyricsText.split('\n\n').filter(v => v.trim()).map((v, i) => ({
          number: i + 1,
          lines: v.split('\n').filter(l => l.trim()),
        })),
        voiceParts: {
          soprano: { notes: sopranoNotes },
          alto: { notes: fillWithRests(altoNotes, sopranoNotes) },
          tenor: { notes: fillWithRests(tenorNotes, sopranoNotes) },
          bass: { notes: fillWithRests(bassNotes, sopranoNotes) },
        },
        sheetMusicImage: sourceHymn?.sheetMusicImage,
      };

      if (isEditing) {
        await updateHymn(hymnNumber, hymnData);
        router.replace(`/hymn/${hymnNumber}`);
      } else {
        const number = await addHymn(hymnData);
        router.replace(`/hymn/${number}`);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to save. Please try again.');
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!sourceHymn && isEditing) {
    return (
      <View style={s.errorContainer}>
        <Stack.Screen options={{ title: 'Not Found' }} />
        <Ionicons name="alert-circle-outline" size={64} color={Colors.error} />
        <Text style={s.errorText}>Hymn not found</Text>
      </View>
    );
  }

  const tempoNum = parseInt(tempo, 10) || 100;

  return (
    <>
      <Stack.Screen
        options={{
          title: isEditing ? `Edit #${hymnNumber}` : isClone ? 'Clone Hymn' : 'Edit Hymn',
          headerBackTitle: 'Back',
        }}
      />

      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Editor tabs: Source Image | Score Preview */}
        <View style={s.tabBar}>
          {hasImage && (
            <TouchableOpacity
              style={[s.tab, activeTab === 'source' && s.tabActive]}
              onPress={() => setActiveTab('source')}
            >
              <Ionicons name="image-outline" size={16} color={activeTab === 'source' ? Colors.textLight : Colors.primary} />
              <Text style={[s.tabText, activeTab === 'source' && s.tabTextActive]}>Source Image</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[s.tab, activeTab === 'score' && s.tabActive]}
            onPress={() => setActiveTab('score')}
          >
            <Ionicons name="musical-notes-outline" size={16} color={activeTab === 'score' ? Colors.textLight : Colors.primary} />
            <Text style={[s.tabText, activeTab === 'score' && s.tabTextActive]}>Score Editor</Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'source' && hasImage && sourceHymn?.sheetMusicImage && (
          <ScrollView style={s.flex} contentContainerStyle={s.pad}>
            <Image
              source={{ uri: sourceHymn.sheetMusicImage }}
              style={[s.sourceImage]}
              resizeMode="contain"
            />
          </ScrollView>
        )}

        {activeTab === 'score' && (
          <ScrollView style={s.flex} contentContainerStyle={s.pad}>
            {/* Basic info */}
            <View style={s.fieldGroup}>
              <Text style={s.label}>Title</Text>
              <TextInput
                style={s.input}
                placeholder="Hymn title"
                placeholderTextColor={Colors.textMuted}
                value={title}
                onChangeText={setTitle}
              />
            </View>

            <View style={s.row}>
              <View style={[s.fieldGroup, s.flex]}>
                <Text style={s.label}>Key</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={s.chipRow}>
                    {KEY_OPTIONS.map(k => (
                      <TouchableOpacity
                        key={k}
                        style={[s.chip, keySignature === k && s.chipActive]}
                        onPress={() => setKeySignature(k)}
                      >
                        <Text style={[s.chipText, keySignature === k && s.chipTextActive]}>{k}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>

            <View style={s.row}>
              <View style={[s.fieldGroup, s.flex]}>
                <Text style={s.label}>Time Signature</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={s.chipRow}>
                    {TIME_SIG_OPTIONS.map(t => (
                      <TouchableOpacity
                        key={t}
                        style={[s.chip, timeSignature === t && s.chipActive]}
                        onPress={() => setTimeSignature(t)}
                      >
                        <Text style={[s.chipText, timeSignature === t && s.chipTextActive]}>{t}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>

            <View style={s.fieldGroup}>
              <Text style={s.label}>Tempo (BPM)</Text>
              <TextInput
                style={[s.input, { width: 100 }]}
                placeholder="100"
                placeholderTextColor={Colors.textMuted}
                value={tempo}
                onChangeText={setTempo}
                keyboardType="numeric"
              />
            </View>

            <View style={s.divider} />

            {/* Staff Editor */}
            <FourVoiceEditor
              sopranoNotes={sopranoNotes}
              altoNotes={altoNotes}
              tenorNotes={tenorNotes}
              bassNotes={bassNotes}
              onSopranoChange={setSopranoNotes}
              onAltoChange={setAltoNotes}
              onTenorChange={setTenorNotes}
              onBassChange={setBassNotes}
              tempo={tempoNum}
              timeSignature={timeSignature}
            />

            <View style={s.divider} />

            {/* Score Preview */}
            {sopranoNotes.length > 0 && (
              <View style={s.previewSection}>
                <Text style={s.sectionTitle}>Score Preview</Text>
                <View style={s.previewCard}>
                  <SheetMusicView
                    hymn={previewHymn}
                    activeParts={activeParts}
                    currentBeat={positionMs}
                    onSeek={handleSeek}
                  />
                </View>
              </View>
            )}

            <View style={s.divider} />

            {/* Lyrics */}
            <View style={s.fieldGroup}>
              <Text style={s.label}>Lyrics</Text>
              <Text style={s.sublabel}>Separate verses with a blank line.</Text>
              <TextInput
                style={[s.input, s.inputLyrics]}
                placeholder={"A-maz-ing grace how sweet the sound\nThat saved a wretch like me"}
                placeholderTextColor={Colors.textMuted}
                value={lyricsText}
                onChangeText={setLyricsText}
                multiline
                textAlignVertical="top"
              />
            </View>

            {/* Save button */}
            <TouchableOpacity
              style={[s.saveBtn, isProcessing && s.saveBtnDisabled]}
              onPress={handleSave}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <ActivityIndicator color={Colors.textLight} />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={22} color={Colors.textLight} />
                  <Text style={s.saveBtnText}>
                    {isEditing ? 'Update Hymn' : isClone ? 'Save Clone' : 'Save Hymn'}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <View style={{ height: 60 }} />
          </ScrollView>
        )}

        {/* Bottom playback controls */}
        <View style={s.controlsArea}>
          <VoicePartSelector activeParts={activeParts} onToggle={togglePart} />
          <PlaybackControls
            isPlaying={isPlaying}
            isLoading={isLoading}
            positionMs={positionMs}
            durationMs={durationMs}
            onPlayPause={handlePlayPause}
            onStop={handleStop}
          />
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  pad: { padding: Spacing.md, paddingBottom: Spacing.xl },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background },
  errorText: { fontSize: FontSize.xl, color: Colors.error, marginTop: Spacing.md },
  tabBar: {
    flexDirection: 'row', backgroundColor: Colors.surfaceAlt,
    marginHorizontal: Spacing.md, marginTop: Spacing.sm,
    borderRadius: BorderRadius.lg, padding: 3,
  },
  tab: {
    flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    paddingVertical: Spacing.sm, borderRadius: BorderRadius.md, gap: 6,
  },
  tabActive: {
    backgroundColor: Colors.primary,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2, shadowRadius: 2,
  },
  tabText: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.primary },
  tabTextActive: { color: Colors.textLight },
  sourceImage: {
    width: SCREEN_WIDTH - Spacing.md * 2,
    height: SCREEN_WIDTH * 1.4,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceAlt,
  },
  fieldGroup: { marginBottom: Spacing.md },
  label: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text, marginBottom: 4 },
  sublabel: { fontSize: FontSize.xs, color: Colors.textMuted, marginBottom: 6 },
  input: {
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
    borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2, fontSize: FontSize.md, color: Colors.text,
  },
  inputLyrics: { minHeight: 120, textAlignVertical: 'top', fontSize: FontSize.sm },
  row: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.sm },
  chipRow: { flexDirection: 'row', gap: Spacing.xs },
  chip: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.lg, backgroundColor: Colors.surface,
    borderWidth: 1, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: FontSize.sm, fontWeight: '500', color: Colors.text },
  chipTextActive: { color: Colors.textLight },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: Spacing.md },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text, marginBottom: Spacing.sm },
  previewSection: { marginBottom: Spacing.sm },
  previewCard: {
    borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.surface, overflow: 'hidden',
  },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.success, paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg, gap: Spacing.sm, marginTop: Spacing.md,
  },
  saveBtnDisabled: { opacity: 0.5 },
  saveBtnText: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textLight },
  controlsArea: {
    backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border,
    paddingBottom: 34, paddingTop: Spacing.sm, paddingHorizontal: Spacing.lg,
    elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1, shadowRadius: 4,
  },
});
