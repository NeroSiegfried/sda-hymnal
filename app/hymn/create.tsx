import { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { useCustomHymns } from '../../src/store/customHymns';
import { Note, Hymn } from '../../src/types';

/* ═══════════════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════════════ */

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

const DURATION_OPTIONS = [
  { label: '𝅝 Whole', value: 4 },
  { label: '𝅗𝅥. Dotted Half', value: 3 },
  { label: '𝅗𝅥 Half', value: 2 },
  { label: '♩. Dotted Qtr', value: 1.5 },
  { label: '♩ Quarter', value: 1 },
  { label: '♪. Dotted 8th', value: 0.75 },
  { label: '♪ Eighth', value: 0.5 },
  { label: '𝅘𝅥𝅯 16th', value: 0.25 },
];

/* ═══════════════════════════════════════════════════════════════
   STEP COMPONENTS
   ═══════════════════════════════════════════════════════════════ */

interface StepProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

function StepSection({ children, title, subtitle }: StepProps) {
  return (
    <View style={sty.section}>
      <Text style={sty.sectionTitle}>{title}</Text>
      {subtitle && <Text style={sty.sectionSubtitle}>{subtitle}</Text>}
      {children}
    </View>
  );
}

function OptionRow({ label, options, value, onChange }: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={sty.optionRow}>
      <Text style={sty.optionLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={sty.optionScroll}>
        {options.map((opt) => (
          <TouchableOpacity
            key={opt}
            style={[sty.optionChip, value === opt && sty.optionChipActive]}
            onPress={() => onChange(opt)}
          >
            <Text style={[sty.optionChipText, value === opt && sty.optionChipTextActive]}>
              {opt}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
   NOTE INPUT PARSER
   ═══════════════════════════════════════════════════════════════

   Accepts shorthand notation like: "G4.1 A4.0.5 B4.1.5 | C5.2"
   Each note: <pitch>.<duration> or "<pitch>/<duration>"
   Bar separator: "|"
   Tie: "~" after duration means tieToNext
   Rest: "R.<duration>"
   ═══════════════════════════════════════════════════════════════ */

function parseNoteLine(text: string): Note[] {
  if (!text.trim()) return [];
  
  const notes: Note[] = [];
  const tokens = text.trim().split(/\s+/);
  let newBar = false;
  
  for (const token of tokens) {
    if (token === '|' || token === '|') {
      newBar = true;
      continue;
    }
    
    const hasTie = token.endsWith('~');
    const clean = hasTie ? token.slice(0, -1) : token;
    
    // Split by '.' or '/'
    const parts = clean.split(/[./]/);
    if (parts.length < 2) continue;
    
    // Pitch part: could be like "G4", "F#4", "Bb3", "R"
    const pitchStr = parts[0];
    const durationStr = parts.slice(1).join('.');
    
    const midi = MIDI_NOTE_MAP[pitchStr] ?? MIDI_NOTE_MAP[pitchStr.toUpperCase()] ?? 0;
    const duration = parseFloat(durationStr);
    
    if (isNaN(duration) || duration <= 0) continue;
    
    const isRest = pitchStr.toUpperCase() === 'R' || midi === 0;
    
    const note: Note = {
      midi: isRest ? 0 : midi,
      duration,
      isRest,
      barBefore: newBar ? true : undefined,
    };
    
    if (hasTie) note.tieToNext = true;
    
    notes.push(note);
    newBar = false;
  }
  
  return notes;
}

function parseVerseLyrics(text: string): string[] {
  return text.split('\n').filter((l) => l.trim().length > 0);
}

/* ═══════════════════════════════════════════════════════════════
   SYLLABLE ALIGNMENT
   ═══════════════════════════════════════════════════════════════ */

function alignSyllablesToNotes(notes: Note[], versesText: string[]): {
  notesWithLyrics: Note[];
  verses: { number: number; lines: string[] }[];
} {
  // Split each verse into syllables (split on spaces and hyphens, keeping hyphens)
  const verseSyllables = versesText.map((text) => {
    const syllables: string[] = [];
    const words = text.split(/\s+/);
    for (const word of words) {
      const parts = word.split(/(-)/);
      for (const part of parts) {
        if (part.trim()) syllables.push(part);
      }
    }
    return syllables;
  });

  const notesWithLyrics = notes.map((n, i) => {
    if (n.isRest || n.midi === 0) return { ...n };
    
    const result: Note = { ...n };
    
    // First verse syllable
    if (verseSyllables[0] && verseSyllables[0][i]) {
      result.syllable = verseSyllables[0][i];
    }
    
    // Additional verse syllables
    if (verseSyllables.length > 1) {
      const vs: Record<number, string> = {};
      for (let v = 1; v < verseSyllables.length; v++) {
        if (verseSyllables[v][i]) {
          vs[v + 1] = verseSyllables[v][i];
        }
      }
      if (Object.keys(vs).length > 0) {
        result.verseSyllables = vs;
      }
    }
    
    return result;
  });

  const verses = versesText.map((text, i) => ({
    number: i + 1,
    lines: parseVerseLyrics(text),
  }));

  return { notesWithLyrics, verses };
}

/* ═══════════════════════════════════════════════════════════════
   MAIN SCREEN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function CreateHymnScreen() {
  const router = useRouter();
  const { addHymn } = useCustomHymns();

  // Step tracking
  const [step, setStep] = useState(0);

  // Basic info
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [composer, setComposer] = useState('');
  const [tuneName, setTuneName] = useState('');
  const [keySignature, setKeySignature] = useState('C');
  const [timeSignature, setTimeSignature] = useState('4/4');
  const [tempo, setTempo] = useState('100');

  // Notes (shorthand text entry)
  const [sopranoText, setSopranoText] = useState('');
  const [altoText, setAltoText] = useState('');
  const [tenorText, setTenorText] = useState('');
  const [bassText, setBassText] = useState('');

  // Lyrics (one text area per verse)
  const [versesText, setVersesText] = useState<string[]>(['']);

  const steps = [
    { title: 'Basic Info', icon: 'information-circle-outline' as const },
    { title: 'Notes', icon: 'musical-notes-outline' as const },
    { title: 'Lyrics', icon: 'document-text-outline' as const },
    { title: 'Review', icon: 'checkmark-circle-outline' as const },
  ];

  const addVerse = () => setVersesText((prev) => [...prev, '']);
  const removeVerse = (idx: number) => {
    if (versesText.length <= 1) return;
    setVersesText((prev) => prev.filter((_, i) => i !== idx));
  };
  const updateVerse = (idx: number, text: string) => {
    setVersesText((prev) => prev.map((v, i) => (i === idx ? text : v)));
  };

  const canProceed = useCallback(() => {
    switch (step) {
      case 0: return title.trim().length > 0;
      case 1: return sopranoText.trim().length > 0;
      case 2: return versesText.some((v) => v.trim().length > 0);
      case 3: return true;
      default: return false;
    }
  }, [step, title, sopranoText, versesText]);

  const handleSave = async () => {
    try {
      // Parse notes
      const sopranoNotes = parseNoteLine(sopranoText);
      const altoNotes = parseNoteLine(altoText);
      const tenorNotes = parseNoteLine(tenorText);
      const bassNotes = parseNoteLine(bassText);

      if (sopranoNotes.length === 0) {
        Alert.alert('Error', 'At least soprano notes are required.');
        return;
      }

      // Fill missing parts with rests matching soprano rhythm
      const fillWithRests = (notes: Note[], reference: Note[]): Note[] => {
        if (notes.length > 0) return notes;
        return reference.map((n) => ({
          midi: 0,
          duration: n.duration,
          isRest: true,
          barBefore: n.barBefore,
        }));
      };

      const filledAlto = fillWithRests(altoNotes, sopranoNotes);
      const filledTenor = fillWithRests(tenorNotes, sopranoNotes);
      const filledBass = fillWithRests(bassNotes, sopranoNotes);

      // Align syllables to notes
      const validVerses = versesText.filter((v) => v.trim().length > 0);
      const { notesWithLyrics, verses } = alignSyllablesToNotes(
        sopranoNotes,
        validVerses
      );

      const hymnData: Omit<Hymn, 'number'> = {
        title: title.trim(),
        author: author.trim() || undefined,
        composer: composer.trim() || undefined,
        tuneName: tuneName.trim() || undefined,
        timeSignature,
        keySignature,
        tempo: parseInt(tempo, 10) || 100,
        sectionIds: [],
        verses,
        voiceParts: {
          soprano: { notes: notesWithLyrics },
          alto: { notes: filledAlto },
          tenor: { notes: filledTenor },
          bass: { notes: filledBass },
        },
      };

      const number = await addHymn(hymnData);
      Alert.alert('Success!', `Hymn #${number} "${title}" has been created.`, [
        { text: 'View Hymn', onPress: () => router.replace(`/hymn/${number}`) },
        { text: 'Create Another', onPress: () => resetForm() },
      ]);
    } catch (e) {
      Alert.alert('Error', 'Failed to save the hymn. Please try again.');
      console.error(e);
    }
  };

  const resetForm = () => {
    setStep(0);
    setTitle('');
    setAuthor('');
    setComposer('');
    setTuneName('');
    setKeySignature('C');
    setTimeSignature('4/4');
    setTempo('100');
    setSopranoText('');
    setAltoText('');
    setTenorText('');
    setBassText('');
    setVersesText(['']);
  };

  const previewNoteCount = (text: string) => {
    const notes = parseNoteLine(text);
    return notes.length;
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Create Hymn',
          headerBackTitle: 'Back',
        }}
      />
      <KeyboardAvoidingView
        style={sty.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={sty.container}>
          {/* Step Indicator */}
          <View style={sty.stepIndicator}>
            {steps.map((s, i) => (
              <TouchableOpacity
                key={i}
                style={[sty.stepDot, i === step && sty.stepDotActive, i < step && sty.stepDotDone]}
                onPress={() => { if (i <= step) setStep(i); }}
              >
                <Ionicons
                  name={i < step ? 'checkmark' : (s.icon as any)}
                  size={16}
                  color={i <= step ? Colors.textLight : Colors.textMuted}
                />
              </TouchableOpacity>
            ))}
            <View style={sty.stepLine} />
          </View>
          <Text style={sty.stepTitle}>{steps[step].title}</Text>

          {/* Content */}
          <ScrollView style={sty.content} contentContainerStyle={sty.contentPad}>
            {step === 0 && (
              <>
                <StepSection title="Title" subtitle="The name of the hymn">
                  <TextInput
                    style={sty.input}
                    placeholder="e.g., Amazing Grace"
                    placeholderTextColor={Colors.textMuted}
                    value={title}
                    onChangeText={setTitle}
                  />
                </StepSection>

                <StepSection title="Author" subtitle="Who wrote the lyrics (optional)">
                  <TextInput
                    style={sty.input}
                    placeholder="e.g., John Newton"
                    placeholderTextColor={Colors.textMuted}
                    value={author}
                    onChangeText={setAuthor}
                  />
                </StepSection>

                <StepSection title="Composer" subtitle="Who composed the tune (optional)">
                  <TextInput
                    style={sty.input}
                    placeholder="e.g., William Walker"
                    placeholderTextColor={Colors.textMuted}
                    value={composer}
                    onChangeText={setComposer}
                  />
                </StepSection>

                <StepSection title="Tune Name" subtitle="The tune/melody name (optional)">
                  <TextInput
                    style={sty.input}
                    placeholder="e.g., NEW BRITAIN"
                    placeholderTextColor={Colors.textMuted}
                    value={tuneName}
                    onChangeText={setTuneName}
                  />
                </StepSection>

                <OptionRow label="Key" options={KEY_OPTIONS} value={keySignature} onChange={setKeySignature} />
                <OptionRow label="Time" options={TIME_SIG_OPTIONS} value={timeSignature} onChange={setTimeSignature} />

                <StepSection title="Tempo" subtitle="Beats per minute">
                  <TextInput
                    style={[sty.input, sty.inputSmall]}
                    placeholder="100"
                    placeholderTextColor={Colors.textMuted}
                    value={tempo}
                    onChangeText={setTempo}
                    keyboardType="numeric"
                  />
                </StepSection>
              </>
            )}

            {step === 1 && (
              <>
                <View style={sty.helpBox}>
                  <Ionicons name="help-circle" size={20} color={Colors.accent} />
                  <Text style={sty.helpText}>
                    Enter notes as: <Text style={sty.helpCode}>NoteName.Duration</Text>{'\n'}
                    Examples: <Text style={sty.helpCode}>G4.1</Text> = quarter,{' '}
                    <Text style={sty.helpCode}>A4.2</Text> = half,{' '}
                    <Text style={sty.helpCode}>C5.0.5</Text> = 8th,{' '}
                    <Text style={sty.helpCode}>D4.0.25</Text> = 16th{'\n'}
                    Dotted: <Text style={sty.helpCode}>E4.1.5</Text> = dotted quarter,{' '}
                    <Text style={sty.helpCode}>F4.3</Text> = dotted half{'\n'}
                    Use <Text style={sty.helpCode}>|</Text> for bar lines,{' '}
                    <Text style={sty.helpCode}>~</Text> for ties{'\n'}
                    Rests: <Text style={sty.helpCode}>R.1</Text> (quarter),{' '}
                    <Text style={sty.helpCode}>R.0.5</Text> (8th rest){'\n'}
                    Sharps: <Text style={sty.helpCode}>F#4.1</Text>, Flats: <Text style={sty.helpCode}>Bb4.1</Text>
                  </Text>
                </View>

                <StepSection title="Soprano (required)" subtitle="Melody — upper treble staff">
                  <TextInput
                    style={[sty.input, sty.inputMultiline]}
                    placeholder="G4.1 A4.1 B4.1 | C5.2 B4.1 | A4.3"
                    placeholderTextColor={Colors.textMuted}
                    value={sopranoText}
                    onChangeText={setSopranoText}
                    multiline
                    textAlignVertical="top"
                  />
                  <Text style={sty.noteCount}>
                    {previewNoteCount(sopranoText)} notes parsed
                  </Text>
                </StepSection>

                <StepSection title="Alto (optional)" subtitle="Lower treble staff">
                  <TextInput
                    style={[sty.input, sty.inputMultiline]}
                    placeholder="D4.1 E4.1 G4.1 | E4.2 D4.1 | C4.3"
                    placeholderTextColor={Colors.textMuted}
                    value={altoText}
                    onChangeText={setAltoText}
                    multiline
                    textAlignVertical="top"
                  />
                  <Text style={sty.noteCount}>
                    {previewNoteCount(altoText)} notes parsed
                  </Text>
                </StepSection>

                <StepSection title="Tenor (optional)" subtitle="Upper bass staff">
                  <TextInput
                    style={[sty.input, sty.inputMultiline]}
                    placeholder="B3.1 C4.1 D4.1 | C4.2 B3.1 | A3.3"
                    placeholderTextColor={Colors.textMuted}
                    value={tenorText}
                    onChangeText={setTenorText}
                    multiline
                    textAlignVertical="top"
                  />
                  <Text style={sty.noteCount}>
                    {previewNoteCount(tenorText)} notes parsed
                  </Text>
                </StepSection>

                <StepSection title="Bass (optional)" subtitle="Lower bass staff">
                  <TextInput
                    style={[sty.input, sty.inputMultiline]}
                    placeholder="G3.1 A3.1 G3.1 | C3.2 G3.1 | F3.3"
                    placeholderTextColor={Colors.textMuted}
                    value={bassText}
                    onChangeText={setBassText}
                    multiline
                    textAlignVertical="top"
                  />
                  <Text style={sty.noteCount}>
                    {previewNoteCount(bassText)} notes parsed
                  </Text>
                </StepSection>
              </>
            )}

            {step === 2 && (
              <>
                <View style={sty.helpBox}>
                  <Ionicons name="help-circle" size={20} color={Colors.accent} />
                  <Text style={sty.helpText}>
                    Enter lyrics for each verse. Use hyphens to split words into syllables{'\n'}
                    (e.g., "A-maz-ing grace how sweet the sound").{'\n'}
                    Each syllable will be aligned to the corresponding soprano note.
                  </Text>
                </View>

                {versesText.map((verse, idx) => (
                  <StepSection key={idx} title={`Verse ${idx + 1}`}>
                    <TextInput
                      style={[sty.input, sty.inputMultiline]}
                      placeholder={`Enter verse ${idx + 1} lyrics...\nUse hyphens for syl-la-ble splits`}
                      placeholderTextColor={Colors.textMuted}
                      value={verse}
                      onChangeText={(t) => updateVerse(idx, t)}
                      multiline
                      textAlignVertical="top"
                    />
                    {versesText.length > 1 && (
                      <TouchableOpacity
                        style={sty.removeVerseBtn}
                        onPress={() => removeVerse(idx)}
                      >
                        <Ionicons name="trash-outline" size={16} color={Colors.error} />
                        <Text style={sty.removeVerseText}>Remove verse</Text>
                      </TouchableOpacity>
                    )}
                  </StepSection>
                ))}

                <TouchableOpacity style={sty.addVerseBtn} onPress={addVerse}>
                  <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
                  <Text style={sty.addVerseText}>Add another verse</Text>
                </TouchableOpacity>
              </>
            )}

            {step === 3 && (
              <>
                <StepSection title="Review Your Hymn">
                  <View style={sty.reviewCard}>
                    <Text style={sty.reviewTitle}>{title || '(untitled)'}</Text>
                    {author ? <Text style={sty.reviewMeta}>Author: {author}</Text> : null}
                    {composer ? <Text style={sty.reviewMeta}>Composer: {composer}</Text> : null}
                    {tuneName ? <Text style={sty.reviewMeta}>Tune: {tuneName}</Text> : null}
                    <Text style={sty.reviewMeta}>
                      Key: {keySignature} • Time: {timeSignature} • Tempo: {tempo} BPM
                    </Text>

                    <View style={sty.reviewDivider} />

                    <Text style={sty.reviewSubhead}>Voice Parts</Text>
                    <Text style={sty.reviewDetail}>
                      Soprano: {previewNoteCount(sopranoText)} notes
                    </Text>
                    {altoText.trim() ? (
                      <Text style={sty.reviewDetail}>
                        Alto: {previewNoteCount(altoText)} notes
                      </Text>
                    ) : null}
                    {tenorText.trim() ? (
                      <Text style={sty.reviewDetail}>
                        Tenor: {previewNoteCount(tenorText)} notes
                      </Text>
                    ) : null}
                    {bassText.trim() ? (
                      <Text style={sty.reviewDetail}>
                        Bass: {previewNoteCount(bassText)} notes
                      </Text>
                    ) : null}

                    <View style={sty.reviewDivider} />

                    <Text style={sty.reviewSubhead}>
                      Lyrics ({versesText.filter((v) => v.trim()).length} verse
                      {versesText.filter((v) => v.trim()).length !== 1 ? 's' : ''})
                    </Text>
                    {versesText.filter((v) => v.trim()).map((v, i) => (
                      <View key={i} style={sty.reviewVerse}>
                        <Text style={sty.reviewVerseNum}>V{i + 1}:</Text>
                        <Text style={sty.reviewVerseText} numberOfLines={2}>
                          {v.trim().substring(0, 80)}...
                        </Text>
                      </View>
                    ))}
                  </View>
                </StepSection>
              </>
            )}
          </ScrollView>

          {/* Bottom Navigation */}
          <View style={sty.bottomBar}>
            {step > 0 && (
              <TouchableOpacity style={sty.navBtn} onPress={() => setStep(step - 1)}>
                <Ionicons name="arrow-back" size={20} color={Colors.primary} />
                <Text style={sty.navBtnText}>Back</Text>
              </TouchableOpacity>
            )}
            <View style={sty.flex} />
            {step < 3 ? (
              <TouchableOpacity
                style={[sty.navBtn, sty.navBtnPrimary, !canProceed() && sty.navBtnDisabled]}
                onPress={() => canProceed() && setStep(step + 1)}
                disabled={!canProceed()}
              >
                <Text style={sty.navBtnTextPrimary}>Next</Text>
                <Ionicons name="arrow-forward" size={20} color={Colors.textLight} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[sty.navBtn, sty.navBtnSave]} onPress={handleSave}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.textLight} />
                <Text style={sty.navBtnTextPrimary}>Save Hymn</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════════════ */

const sty = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.xl,
    position: 'relative',
  },
  stepLine: {
    position: 'absolute',
    left: '20%',
    right: '20%',
    height: 2,
    backgroundColor: Colors.border,
    top: '50%',
    zIndex: -1,
  },
  stepDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
    zIndex: 1,
  },
  stepDotActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  stepDotDone: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  stepTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  content: {
    flex: 1,
  },
  contentPad: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginBottom: Spacing.sm,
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
  inputSmall: {
    width: 100,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: FontSize.sm,
  },
  optionRow: {
    marginBottom: Spacing.lg,
  },
  optionLabel: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  optionScroll: {
    flexGrow: 0,
  },
  optionChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: Spacing.sm,
  },
  optionChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  optionChipText: {
    fontSize: FontSize.md,
    fontWeight: '500',
    color: Colors.text,
  },
  optionChipTextActive: {
    color: Colors.textLight,
  },
  helpBox: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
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
    marginTop: 4,
    textAlign: 'right',
  },
  addVerseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: BorderRadius.md,
    borderStyle: 'dashed',
  },
  addVerseText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
  },
  removeVerseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: Spacing.sm,
    alignSelf: 'flex-end',
  },
  removeVerseText: {
    fontSize: FontSize.sm,
    color: Colors.error,
  },
  reviewCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reviewTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: Spacing.sm,
  },
  reviewMeta: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  reviewDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginVertical: Spacing.md,
  },
  reviewSubhead: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  reviewDetail: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  reviewVerse: {
    flexDirection: 'row',
    marginBottom: 4,
    gap: Spacing.sm,
  },
  reviewVerseNum: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.primary,
  },
  reviewVerseText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingBottom: 34, // safe area
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.md,
  },
  navBtnPrimary: {
    backgroundColor: Colors.primary,
  },
  navBtnSave: {
    backgroundColor: Colors.success,
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
  },
  navBtnTextPrimary: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textLight,
  },
});
