import { useState, useRef } from 'react';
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
import { useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { useCustomHymns } from '../../src/store/customHymns';
import { Note, Hymn } from '../../src/types';

/* ═══════════════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════════════ */

const SCREEN_WIDTH = Dimensions.get('window').width;

const KEY_OPTIONS = ['C', 'G', 'D', 'A', 'E', 'B', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb'];
const TIME_SIG_OPTIONS = ['4/4', '3/4', '2/4', '6/8', '9/8', '12/8', '3/2', '2/2', '3/8'];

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

/* ═══════════════════════════════════════════════════════════════
   NOTE PARSER (same as create.tsx)
   ═══════════════════════════════════════════════════════════════ */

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

function parseVerseLyrics(text: string): string[] {
  return text.split('\n').filter((l) => l.trim().length > 0);
}

function alignSyllablesToNotes(notes: Note[], versesText: string[]) {
  const verseSyllables = versesText.map((text) => {
    const syllables: string[] = [];
    const words = text.split(/\s+/);
    for (const word of words) {
      const parts = word.split(/(-)/);
      for (const part of parts) { if (part.trim()) syllables.push(part); }
    }
    return syllables;
  });
  const notesWithLyrics = notes.map((n, i) => {
    if (n.isRest || n.midi === 0) return { ...n };
    const result: Note = { ...n };
    if (verseSyllables[0] && verseSyllables[0][i]) result.syllable = verseSyllables[0][i];
    if (verseSyllables.length > 1) {
      const vs: Record<number, string> = {};
      for (let v = 1; v < verseSyllables.length; v++) {
        if (verseSyllables[v][i]) vs[v + 1] = verseSyllables[v][i];
      }
      if (Object.keys(vs).length > 0) result.verseSyllables = vs;
    }
    return result;
  });
  const verses = versesText.map((text, i) => ({ number: i + 1, lines: parseVerseLyrics(text) }));
  return { notesWithLyrics, verses };
}

/* ═══════════════════════════════════════════════════════════════
   MAIN SCREEN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function ScanScreen() {
  const router = useRouter();
  const { addHymn } = useCustomHymns();

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageAspect, setImageAspect] = useState(1.5);
  const [step, setStep] = useState<'pick' | 'transcribe' | 'review'>('pick');
  const [isProcessing, setIsProcessing] = useState(false);

  // Transcription fields
  const [title, setTitle] = useState('');
  const [keySignature, setKeySignature] = useState('C');
  const [timeSignature, setTimeSignature] = useState('4/4');
  const [tempo, setTempo] = useState('100');
  const [sopranoText, setSopranoText] = useState('');
  const [altoText, setAltoText] = useState('');
  const [tenorText, setTenorText] = useState('');
  const [bassText, setBassText] = useState('');
  const [lyricsText, setLyricsText] = useState('');

  const pickImage = async (source: 'camera' | 'gallery') => {
    try {
      let result: ImagePicker.ImagePickerResult;
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission Required', 'Camera access is needed to scan sheet music.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 1,
        });
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission Required', 'Photo library access is needed to select sheet music images.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 1,
        });
      }

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        setImageUri(asset.uri);
        if (asset.width && asset.height) {
          setImageAspect(asset.height / asset.width);
        }
        setStep('transcribe');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
      console.error(e);
    }
  };

  const previewNoteCount = (text: string) => parseNoteLine(text).length;

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Title', 'Please enter a hymn title.');
      return;
    }
    const sopranoNotes = parseNoteLine(sopranoText);
    if (sopranoNotes.length === 0) {
      Alert.alert('Missing Notes', 'At least the soprano part is required.');
      return;
    }

    setIsProcessing(true);
    try {
      const altoNotes = parseNoteLine(altoText);
      const tenorNotes = parseNoteLine(tenorText);
      const bassNotes = parseNoteLine(bassText);

      const fillWithRests = (notes: Note[], ref: Note[]): Note[] => {
        if (notes.length > 0) return notes;
        return ref.map((n) => ({ midi: 0, duration: n.duration, isRest: true, barBefore: n.barBefore }));
      };

      const validVerses = lyricsText.split('\n\n').filter((v) => v.trim().length > 0);
      const { notesWithLyrics, verses } = alignSyllablesToNotes(sopranoNotes, validVerses);

      const hymnData: Omit<Hymn, 'number'> = {
        title: title.trim(),
        timeSignature,
        keySignature,
        tempo: parseInt(tempo, 10) || 100,
        sectionIds: [],
        verses,
        voiceParts: {
          soprano: { notes: notesWithLyrics },
          alto: { notes: fillWithRests(altoNotes, sopranoNotes) },
          tenor: { notes: fillWithRests(tenorNotes, sopranoNotes) },
          bass: { notes: fillWithRests(bassNotes, sopranoNotes) },
        },
        sheetMusicImage: imageUri ?? undefined,
      };

      const number = await addHymn(hymnData);
      Alert.alert('Success!', `Hymn #${number} "${title}" has been created from your image.`, [
        { text: 'View Hymn', onPress: () => router.replace(`/hymn/${number}`) },
        { text: 'Done', onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert('Error', 'Failed to save the hymn. Please try again.');
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Scan Sheet Music',
          headerBackTitle: 'Back',
        }}
      />
      <KeyboardAvoidingView
        style={sty.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {step === 'pick' && (
          <View style={sty.pickContainer}>
            <View style={sty.pickIcon}>
              <Ionicons name="camera-outline" size={64} color={Colors.primary} />
            </View>
            <Text style={sty.pickTitle}>Scan Sheet Music</Text>
            <Text style={sty.pickSubtitle}>
              Take a photo or select an image of sheet music, then transcribe the notes while
              viewing the image as reference.
            </Text>

            <View style={sty.pickActions}>
              <TouchableOpacity style={sty.pickBtn} onPress={() => pickImage('camera')}>
                <Ionicons name="camera" size={28} color={Colors.textLight} />
                <Text style={sty.pickBtnText}>Take Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[sty.pickBtn, sty.pickBtnSecondary]}
                onPress={() => pickImage('gallery')}
              >
                <Ionicons name="images" size={28} color={Colors.primary} />
                <Text style={[sty.pickBtnText, sty.pickBtnTextSecondary]}>Choose from Gallery</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {step === 'transcribe' && (
          <ScrollView style={sty.flex} contentContainerStyle={sty.transcribePad}>
            {/* Image preview */}
            {imageUri && (
              <View style={sty.imageContainer}>
                <Image
                  source={{ uri: imageUri }}
                  style={[sty.previewImage, { aspectRatio: 1 / imageAspect }]}
                  resizeMode="contain"
                />
                <TouchableOpacity
                  style={sty.changeImageBtn}
                  onPress={() => { setStep('pick'); setImageUri(null); }}
                >
                  <Ionicons name="refresh" size={16} color={Colors.primary} />
                  <Text style={sty.changeImageText}>Change Image</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={sty.divider} />

            <Text style={sty.sectionTitle}>Transcribe from Image</Text>
            <Text style={sty.sectionSubtitle}>
              Enter the notes you see in the sheet music image above. Use the reference image while typing.
            </Text>

            {/* Basic info */}
            <View style={sty.fieldGroup}>
              <Text style={sty.label}>Title</Text>
              <TextInput
                style={sty.input}
                placeholder="Hymn title"
                placeholderTextColor={Colors.textMuted}
                value={title}
                onChangeText={setTitle}
              />
            </View>

            <View style={sty.row}>
              <View style={[sty.fieldGroup, sty.flex]}>
                <Text style={sty.label}>Key</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={sty.chipRow}>
                    {KEY_OPTIONS.map((k) => (
                      <TouchableOpacity
                        key={k}
                        style={[sty.chip, keySignature === k && sty.chipActive]}
                        onPress={() => setKeySignature(k)}
                      >
                        <Text style={[sty.chipText, keySignature === k && sty.chipTextActive]}>{k}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>

            <View style={sty.row}>
              <View style={[sty.fieldGroup, sty.flex]}>
                <Text style={sty.label}>Time Signature</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={sty.chipRow}>
                    {TIME_SIG_OPTIONS.map((t) => (
                      <TouchableOpacity
                        key={t}
                        style={[sty.chip, timeSignature === t && sty.chipActive]}
                        onPress={() => setTimeSignature(t)}
                      >
                        <Text style={[sty.chipText, timeSignature === t && sty.chipTextActive]}>{t}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>

            <View style={sty.fieldGroup}>
              <Text style={sty.label}>Tempo (BPM)</Text>
              <TextInput
                style={[sty.input, { width: 100 }]}
                placeholder="100"
                placeholderTextColor={Colors.textMuted}
                value={tempo}
                onChangeText={setTempo}
                keyboardType="numeric"
              />
            </View>

            <View style={sty.divider} />

            {/* Help box */}
            <View style={sty.helpBox}>
              <Ionicons name="help-circle" size={20} color={Colors.accent} />
              <Text style={sty.helpText}>
                <Text style={sty.helpCode}>NoteName.Duration</Text> — e.g.{' '}
                <Text style={sty.helpCode}>G4.1</Text> = quarter,{' '}
                <Text style={sty.helpCode}>A4.2</Text> = half,{' '}
                <Text style={sty.helpCode}>C5.0.5</Text> = 8th{'\n'}
                <Text style={sty.helpCode}>|</Text> = barline,{' '}
                <Text style={sty.helpCode}>~</Text> = tie,{' '}
                <Text style={sty.helpCode}>R.1</Text> = rest
              </Text>
            </View>

            {/* Voice parts */}
            <View style={sty.fieldGroup}>
              <Text style={sty.label}>Soprano (required)</Text>
              <TextInput
                style={[sty.input, sty.inputMulti]}
                placeholder="G4.1 A4.1 B4.1 | C5.2 B4.1 | A4.3"
                placeholderTextColor={Colors.textMuted}
                value={sopranoText}
                onChangeText={setSopranoText}
                multiline
                textAlignVertical="top"
              />
              <Text style={sty.noteCount}>{previewNoteCount(sopranoText)} notes</Text>
            </View>

            <View style={sty.fieldGroup}>
              <Text style={sty.label}>Alto (optional)</Text>
              <TextInput
                style={[sty.input, sty.inputMulti]}
                placeholder="D4.1 E4.1 G4.1 | E4.2 D4.1 | C4.3"
                placeholderTextColor={Colors.textMuted}
                value={altoText}
                onChangeText={setAltoText}
                multiline
                textAlignVertical="top"
              />
              <Text style={sty.noteCount}>{previewNoteCount(altoText)} notes</Text>
            </View>

            <View style={sty.fieldGroup}>
              <Text style={sty.label}>Tenor (optional)</Text>
              <TextInput
                style={[sty.input, sty.inputMulti]}
                placeholder="B3.1 C4.1 D4.1 | C4.2 B3.1 | A3.3"
                placeholderTextColor={Colors.textMuted}
                value={tenorText}
                onChangeText={setTenorText}
                multiline
                textAlignVertical="top"
              />
              <Text style={sty.noteCount}>{previewNoteCount(tenorText)} notes</Text>
            </View>

            <View style={sty.fieldGroup}>
              <Text style={sty.label}>Bass (optional)</Text>
              <TextInput
                style={[sty.input, sty.inputMulti]}
                placeholder="G3.1 A3.1 G3.1 | C3.2 G3.1 | F3.3"
                placeholderTextColor={Colors.textMuted}
                value={bassText}
                onChangeText={setBassText}
                multiline
                textAlignVertical="top"
              />
              <Text style={sty.noteCount}>{previewNoteCount(bassText)} notes</Text>
            </View>

            <View style={sty.divider} />

            <View style={sty.fieldGroup}>
              <Text style={sty.label}>Lyrics</Text>
              <Text style={sty.sublabel}>Separate verses with a blank line. Use hyphens for syl-la-ble splits.</Text>
              <TextInput
                style={[sty.input, sty.inputLyrics]}
                placeholder={"A-maz-ing grace how sweet the sound\nThat saved a wretch like me\n\n'Twas grace that taught my heart to fear"}
                placeholderTextColor={Colors.textMuted}
                value={lyricsText}
                onChangeText={setLyricsText}
                multiline
                textAlignVertical="top"
              />
            </View>

            {/* Save button */}
            <TouchableOpacity
              style={[sty.saveBtn, isProcessing && sty.saveBtnDisabled]}
              onPress={handleSave}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <ActivityIndicator color={Colors.textLight} />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={22} color={Colors.textLight} />
                  <Text style={sty.saveBtnText}>Save Hymn</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={{ height: 60 }} />
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════════════ */

const sty = StyleSheet.create({
  flex: { flex: 1 },
  pickContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    backgroundColor: Colors.background,
  },
  pickIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  pickTitle: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  pickSubtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xl,
    maxWidth: 320,
  },
  pickActions: {
    width: '100%',
    maxWidth: 300,
    gap: Spacing.md,
  },
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  pickBtnSecondary: {
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  pickBtnText: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textLight,
  },
  pickBtnTextSecondary: {
    color: Colors.primary,
  },
  transcribePad: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
    backgroundColor: Colors.background,
  },
  imageContainer: {
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  previewImage: {
    width: SCREEN_WIDTH - Spacing.md * 2,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceAlt,
  },
  changeImageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: Spacing.sm,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceAlt,
  },
  changeImageText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  sectionSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
  fieldGroup: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 4,
  },
  sublabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  inputMulti: {
    minHeight: 70,
    textAlignVertical: 'top',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: FontSize.sm,
  },
  inputLyrics: {
    minHeight: 120,
    textAlignVertical: 'top',
    fontSize: FontSize.sm,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: FontSize.sm,
    fontWeight: '500',
    color: Colors.text,
  },
  chipTextActive: {
    color: Colors.textLight,
  },
  helpBox: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  helpText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  helpCode: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '600',
    color: Colors.primary,
  },
  noteCount: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 2,
    textAlign: 'right',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.success,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textLight,
  },
});
