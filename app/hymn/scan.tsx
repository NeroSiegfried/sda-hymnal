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
  Modal,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { useCustomHymns } from '../../src/store/customHymns';
import { Note, Hymn, VoicePart, EditorTab } from '../../src/types';
import {
  recognizeSheetMusic,
  isOcrConfigured,
  setOcrApiKeyForProvider,
  getOcrApiKeyForProvider,
  getOcrProvider,
  setOcrProvider,
  clearOcrApiKeyForProvider,
  getAllOcrApiKeys,
  setAllOcrApiKeys,
  OcrProvider,
  OcrResult,
} from '../../src/services/ocr';
import { createHymnAudioEngine, HymnAudioEngine } from '../../src/audio/engine';
import { FourVoiceEditor } from '../../src/components/StaffEditor';
import SheetMusicView from '../../src/components/SheetMusicView';
import VoicePartSelector from '../../src/components/VoicePartSelector';
import PlaybackControls from '../../src/components/PlaybackControls';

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

const MIDI_TO_NAME: Record<number, string> = {};
for (const [name, midi] of Object.entries(MIDI_NOTE_MAP)) {
  if (midi > 0 && !MIDI_TO_NAME[midi]) MIDI_TO_NAME[midi] = name;
}

const VOICE_COLORS: Record<string, string> = {
  soprano: Colors.soprano,
  alto: Colors.alto,
  tenor: Colors.tenor,
  bass: Colors.bass,
};

/* ═══════════════════════════════════════════════════════════════
   NOTE PARSER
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
   VOICE PREVIEW: per-voice playback with visual feedback
   ═══════════════════════════════════════════════════════════════ */

function VoicePreview({
  label,
  text,
  color,
  tempo,
  onChangeText,
}: {
  label: string;
  text: string;
  color: string;
  tempo: number;
  onChangeText: (t: string) => void;
}) {
  const notes = parseNoteLine(text);
  const engineRef = useRef<HymnAudioEngine | null>(null);
  const [playing, setPlaying] = useState(false);
  const [playingIdx, setPlayingIdx] = useState(-1);

  useEffect(() => {
    return () => { engineRef.current?.unload(); };
  }, []);

  const playVoice = useCallback(async () => {
    if (notes.length === 0) return;
    if (playing) {
      await engineRef.current?.stop();
      setPlaying(false);
      setPlayingIdx(-1);
      return;
    }
    const engine = createHymnAudioEngine();
    engineRef.current = engine;
    const dummyParts: Record<VoicePart, { notes: Note[] }> = {
      soprano: { notes: label === 'Soprano' ? notes : [] },
      alto: { notes: label === 'Alto' ? notes : [] },
      tenor: { notes: label === 'Tenor' ? notes : [] },
      bass: { notes: label === 'Bass' ? notes : [] },
    };
    const activeMap = { soprano: label === 'Soprano', alto: label === 'Alto', tenor: label === 'Tenor', bass: label === 'Bass' };

    try {
      await engine.prepare(dummyParts, activeMap, tempo);

      const bps = tempo / 60;
      const beatPositions: number[] = [];
      let b = 0;
      for (const n of notes) { beatPositions.push(b); b += n.duration; }

      engine.onStatusUpdate((posMs, isPlaying) => {
        if (!isPlaying) { setPlaying(false); setPlayingIdx(-1); return; }
        setPlaying(true);
        // Find current note index from position
        const posSec = posMs / 1000;
        const currentBeat = posSec * bps;
        let idx = -1;
        for (let i = beatPositions.length - 1; i >= 0; i--) {
          if (currentBeat >= beatPositions[i] - 0.01) { idx = i; break; }
        }
        setPlayingIdx(idx);
      });

      await engine.play();
      setPlaying(true);
    } catch (e) {
      console.warn('Preview play failed:', e);
    }
  }, [notes, playing, label, tempo]);

  // Duration display helper
  const durLabel = (d: number) => {
    if (d >= 4) return '𝅝';
    if (d >= 3) return '𝅗𝅥.';
    if (d >= 2) return '𝅗𝅥';
    if (d >= 1.5) return '♩.';
    if (d >= 1) return '♩';
    if (d >= 0.5) return '♪';
    return '𝅘𝅥𝅯';
  };

  return (
    <View style={sty.voicePreviewContainer}>
      <View style={sty.voiceHeader}>
        <View style={[sty.voiceDot, { backgroundColor: color }]} />
        <Text style={sty.voiceLabel}>{label}</Text>
        <Text style={sty.noteCountBadge}>{notes.length} notes</Text>
        {notes.length > 0 && (
          <TouchableOpacity onPress={playVoice} style={sty.playVoiceBtn}>
            <Ionicons name={playing ? 'stop' : 'play'} size={16} color={color} />
          </TouchableOpacity>
        )}
      </View>

      {/* Visual note strip */}
      {notes.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={sty.noteStrip}>
          <View style={sty.noteStripRow}>
            {notes.map((n, i) => {
              const isActive = i === playingIdx;
              const isBar = n.barBefore && i > 0;
              return (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {isBar && <View style={sty.barMarker} />}
                  <View style={[
                    sty.noteChip,
                    { borderColor: color, minWidth: 28 + n.duration * 14 },
                    isActive && { backgroundColor: color + '30' },
                    n.isRest && sty.restChip,
                  ]}>
                    <Text style={[sty.noteChipPitch, { color: n.isRest ? Colors.textMuted : color }]}>
                      {n.isRest ? '𝄾' : (MIDI_TO_NAME[n.midi] || `M${n.midi}`)}
                    </Text>
                    <Text style={sty.noteChipDur}>{durLabel(n.duration)}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      {/* Text editor */}
      <TextInput
        style={[sty.input, sty.inputMulti, { borderLeftColor: color, borderLeftWidth: 3 }]}
        placeholder="G4.1 A4.1 B4.1 | C5.2 B4.1 | A4.3"
        placeholderTextColor={Colors.textMuted}
        value={text}
        onChangeText={onChangeText}
        multiline
        textAlignVertical="top"
      />
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
   API KEY SETTINGS MODAL
   ═══════════════════════════════════════════════════════════════ */

function ApiKeyModal({
  visible,
  onClose,
  onSaved,
}: {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [keys, setKeys] = useState<Record<'openai' | 'google' | 'groq' | 'nova', string>>({
    openai: '', google: '', groq: '', nova: '',
  });
  const [provider, setProviderLocal] = useState<OcrProvider>('groq');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      getAllOcrApiKeys().then(k => setKeys(k as any));
      getOcrProvider().then((p: OcrProvider) => setProviderLocal(p));
    }
  }, [visible]);

  const handleSave = async () => {
    // Note: Nova does not use the OCR API key store, but we allow selecting it
    const activeKey = keys[provider];
    if (provider !== 'nova' && !activeKey.trim()) {
      Alert.alert('Required', `Please enter an API key for ${providerLabels[provider]}.`);
      return;
    }
    setSaving(true);
    try {
      await setAllOcrApiKeys({
        openai: keys.openai.trim(),
        google: keys.google.trim(),
        groq: keys.groq.trim(),
        nova: keys.nova, // nova uses AWS Settings, so this is a no-op but keeps TS happy
      });
      await setOcrProvider(provider);
      onSaved();
      onClose();
    } catch {
      Alert.alert('Error', 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearProvider = async (p: OcrProvider) => {
    if (p !== 'nova') {
      await clearOcrApiKeyForProvider(p);
      setKeys(prev => ({ ...prev, [p]: '' }));
    }
  };

  const providerLabels: Record<OcrProvider, string> = {
    groq: 'Groq (Free)',
    openai: 'OpenAI',
    google: 'Google',
    nova: 'Amazon Nova',
  };

  const providerHints: Record<OcrProvider, { placeholder: string; url: string }> = {
    groq: { placeholder: 'gsk_...', url: 'console.groq.com/keys' },
    openai: { placeholder: 'sk-...', url: 'platform.openai.com/api-keys' },
    google: { placeholder: 'AIza...', url: 'aistudio.google.com/apikey' },
    nova: { placeholder: '(Configure AWS credentials in Create Tab)', url: 'AWS IAM Console' },
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={sty.modalOverlay}>
        <View style={sty.modalContent}>
          <View style={sty.modalHeader}>
            <Text style={sty.modalTitle}>AI Music Recognition</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <Text style={sty.modalDesc}>
            Select the active AI provider to use for sheet music scanning and enter its API key.
          </Text>

          <View style={[sty.providerRow, { overflow: 'visible', flexWrap: 'wrap' }]}>
            {(['groq', 'openai', 'google', 'nova'] as OcrProvider[]).map(p => (
              <TouchableOpacity
                key={p}
                style={[sty.providerBtn, provider === p && sty.providerBtnActive, { marginBottom: Spacing.xs, width: '48%' }]}
                onPress={() => setProviderLocal(p)}
              >
                <Text style={[sty.providerText, provider === p && sty.providerTextActive]}>
                  {providerLabels[p]}
                </Text>
                {((p !== 'nova' && keys[p].length > 0) || p === 'nova') && (
                  <Ionicons name="checkmark-circle" size={12} color={provider === p ? Colors.textLight : Colors.success} style={{ marginLeft: 4 }} />
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Active provider key input (Tab Content) */}
          <View style={{ marginBottom: Spacing.sm, marginTop: Spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[sty.label, { marginBottom: 2 }]}>
                {providerLabels[provider]} Setup
              </Text>
              {provider !== 'nova' && keys[provider].length > 0 && (
                <TouchableOpacity onPress={() => handleClearProvider(provider)}>
                  <Ionicons name="close-circle-outline" size={16} color={Colors.error} />
                </TouchableOpacity>
              )}
            </View>
            {provider === 'nova' ? (
              <View style={{ backgroundColor: Colors.surface, padding: Spacing.md, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border }}>
                <Text style={{ fontSize: FontSize.sm, color: Colors.text, marginBottom: Spacing.sm }}>
                  Amazon Nova uses the AWS credentials from the central AWS Settings. 
                  To update your AWS keys, go back to the Create tab and tap "AWS Settings".
                </Text>
              </View>
            ) : (
              <>
                <TextInput
                  style={[sty.input, { borderColor: Colors.primary }]}
                  placeholder={providerHints[provider].placeholder}
                  placeholderTextColor={Colors.textMuted}
                  value={keys[provider]}
                  onChangeText={(v) => setKeys(prev => ({ ...prev, [provider]: v }))}
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry
                />
                <Text style={[sty.modalHint, { marginTop: 4 }]}>
                  Get your key at {providerHints[provider].url}
                </Text>
              </>
            )}
          </View>

          <View style={sty.modalActions}>
            <TouchableOpacity
              style={[sty.saveKeyBtn, saving && { opacity: 0.5 }]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={Colors.textLight} size="small" />
              ) : (
                <Text style={sty.saveKeyBtnText}>Save All</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MAIN SCREEN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function ScanScreen() {
  const router = useRouter();
  const { addHymn } = useCustomHymns();

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageAspect, setImageAspect] = useState(1.5);
  const [step, setStep] = useState<'pick' | 'scanning' | 'transcribe'>('pick');
  const [isProcessing, setIsProcessing] = useState(false);
  const [scanStatus, setScanStatus] = useState('');
  const [ocrConfigured, setOcrConfigured] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [ocrWarnings, setOcrWarnings] = useState<string[]>([]);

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
  const [editorMode, setEditorMode] = useState<'staff' | 'text'>('staff');

  // Note arrays for the visual staff editor
  const [sopranoNotes, setSopranoNotes] = useState<Note[]>([]);
  const [altoNotes, setAltoNotes] = useState<Note[]>([]);
  const [tenorNotes, setTenorNotes] = useState<Note[]>([]);
  const [bassNotes, setBassNotes] = useState<Note[]>([]);

  // Editor tabs: source image vs score
  const [activeTab, setActiveTab] = useState<EditorTab>('score');

  // Multi-voice playback
  const [activeParts, setActiveParts] = useState<Record<VoicePart, boolean>>({
    soprano: true, alto: true, tenor: true, bass: true,
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const playbackEngineRef = useRef<HymnAudioEngine | null>(null);

  useEffect(() => {
    isOcrConfigured().then(setOcrConfigured);
  }, []);

  // Playback engine lifecycle
  useEffect(() => {
    const engine = createHymnAudioEngine();
    playbackEngineRef.current = engine;
    engine.onStatusUpdate((pos, playing) => {
      setPositionMs(pos);
      setIsPlaying(playing);
    });
    return () => { engine.unload(); };
  }, []);

  // Build preview hymn for SheetMusicView + playback
  const previewHymn = useMemo((): Hymn | null => {
    const sNotes = editorMode === 'staff' ? sopranoNotes : parseNoteLine(sopranoText);
    if (sNotes.length === 0) return null;
    return {
      number: 0,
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
        soprano: { notes: sNotes },
        alto: { notes: editorMode === 'staff' ? altoNotes : parseNoteLine(altoText) },
        tenor: { notes: editorMode === 'staff' ? tenorNotes : parseNoteLine(tenorText) },
        bass: { notes: editorMode === 'staff' ? bassNotes : parseNoteLine(bassText) },
      },
    };
  }, [title, timeSignature, keySignature, tempo, lyricsText,
    sopranoNotes, altoNotes, tenorNotes, bassNotes,
    sopranoText, altoText, tenorText, bassText, editorMode]);

  // Prepare audio when parts/notes change
  const prepareAudio = useCallback(async () => {
    if (!playbackEngineRef.current || !previewHymn) return;
    const hasActive = Object.values(activeParts).some(v => v);
    if (!hasActive) return;
    setIsLoading(true);
    try {
      await playbackEngineRef.current.prepare(previewHymn.voiceParts, activeParts, previewHymn.tempo);
      setDurationMs(playbackEngineRef.current.getDurationMs());
    } catch (e) {
      console.warn('Failed to prepare audio:', e);
    } finally {
      setIsLoading(false);
    }
  }, [previewHymn, activeParts]);

  useEffect(() => { prepareAudio(); }, [prepareAudio]);

  const togglePart = (part: VoicePart) => {
    setActiveParts(prev => ({ ...prev, [part]: !prev[part] }));
    if (isPlaying) { playbackEngineRef.current?.stop(); setIsPlaying(false); }
  };
  const handlePlayPause = async () => {
    if (!playbackEngineRef.current) return;
    if (isPlaying) await playbackEngineRef.current.pause();
    else await playbackEngineRef.current.play();
  };
  const handleStop = async () => {
    if (!playbackEngineRef.current) return;
    await playbackEngineRef.current.stop();
    setIsPlaying(false); setPositionMs(0);
  };
  const handleSeek = useCallback(async (ms: number) => {
    if (!playbackEngineRef.current) return;
    setPositionMs(ms);
    await playbackEngineRef.current.seek(ms);
  }, []);

  const pickImage = async (source: 'camera' | 'gallery') => {
    try {
      let result: ImagePicker.ImagePickerResult;
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission Required', 'Camera access is needed to scan sheet music.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission Required', 'Photo library access is needed to select images.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      }

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        setImageUri(asset.uri);
        if (asset.width && asset.height) setImageAspect(asset.height / asset.width);
        // Re-check at pick time in case user just configured credentials
        const configured = await isOcrConfigured();
        setOcrConfigured(configured);
        if (configured) {
          runOcr(asset.uri);
        } else {
          setStep('transcribe');
        }
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
      console.error(e);
    }
  };

  const runOcr = async (uri: string) => {
    setStep('scanning');
    setScanStatus('Preparing image…');
    setOcrWarnings([]);
    try {
      setScanStatus('Sending to AI for recognition…');
      const result = await recognizeSheetMusic(uri);
      const warnings: string[] = [];
      applyOcrResult(result, warnings);
      setOcrWarnings(warnings);
      setScanStatus('');
      setStep('transcribe');
    } catch (err: any) {
      if (err.message === 'NO_API_KEY') {
        setShowSettings(true);
        setStep('transcribe');
      } else {
        Alert.alert(
          'Recognition Failed',
          `${err.message}\n\nYou can still transcribe manually.`,
          [{ text: 'OK', onPress: () => setStep('transcribe') }],
        );
      }
    }
  };

  const applyOcrResult = (result: OcrResult, warnings: string[]) => {
    setTitle(result.title);
    setKeySignature(result.keySignature);
    setTimeSignature(result.timeSignature);
    setTempo(String(result.tempo));
    setSopranoText(result.soprano);
    setAltoText(result.alto);
    setTenorText(result.tenor);
    setBassText(result.bass);
    setLyricsText(result.lyrics);
    setOcrConfidence(result.confidence);

    // Sync parsed notes to the visual staff editor
    setSopranoNotes(parseNoteLine(result.soprano));
    setAltoNotes(parseNoteLine(result.alto));
    setTenorNotes(parseNoteLine(result.tenor));
    setBassNotes(parseNoteLine(result.bass));

    // Generate user-visible warnings
    if (result.confidence < 0.3) {
      warnings.push('Very low confidence — the AI struggled with this image. Please verify all fields carefully.');
    } else if (result.confidence < 0.5) {
      warnings.push('Low confidence — some notes may be incorrect. Please review.');
    }
    if (!result.soprano && !result.alto) {
      warnings.push('No treble staff notes detected. You may need to transcribe manually.');
    }
    if (!result.tenor && !result.bass) {
      warnings.push('No bass staff notes detected.');
    }
    if (!result.lyrics) {
      warnings.push('No lyrics detected — add them manually if needed.');
    }
    const soprCount = parseNoteLine(result.soprano).length;
    const altoCount = parseNoteLine(result.alto).length;
    if (soprCount > 0 && altoCount > 0 && Math.abs(soprCount - altoCount) > soprCount * 0.3) {
      warnings.push(`Soprano (${soprCount} notes) and Alto (${altoCount} notes) differ significantly — check for missing notes.`);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Title', 'Please enter a hymn title.');
      return;
    }

    // Use visual editor notes or text-parsed notes depending on mode
    const finalSoprano = editorMode === 'staff' ? sopranoNotes : parseNoteLine(sopranoText);
    if (finalSoprano.length === 0) {
      Alert.alert('Missing Notes', 'At least the soprano part is required.');
      return;
    }

    setIsProcessing(true);
    try {
      const finalAlto = editorMode === 'staff' ? altoNotes : parseNoteLine(altoText);
      const finalTenor = editorMode === 'staff' ? tenorNotes : parseNoteLine(tenorText);
      const finalBass = editorMode === 'staff' ? bassNotes : parseNoteLine(bassText);

      const fillWithRests = (notes: Note[], ref: Note[]): Note[] => {
        if (notes.length > 0) return notes;
        return ref.map((n) => ({ midi: 0, duration: n.duration, isRest: true, barBefore: n.barBefore }));
      };

      const validVerses = lyricsText.split('\n\n').filter((v) => v.trim().length > 0);
      const { notesWithLyrics, verses } = alignSyllablesToNotes(finalSoprano, validVerses);

      const hymnData: Omit<Hymn, 'number'> = {
        title: title.trim(),
        timeSignature,
        keySignature,
        tempo: parseInt(tempo, 10) || 100,
        sectionIds: [],
        verses,
        voiceParts: {
          soprano: { notes: notesWithLyrics },
          alto: { notes: fillWithRests(finalAlto, finalSoprano) },
          tenor: { notes: fillWithRests(finalTenor, finalSoprano) },
          bass: { notes: fillWithRests(finalBass, finalSoprano) },
        },
        sheetMusicImage: imageUri ?? undefined,
      };

      const number = await addHymn(hymnData);
      
      // Navigate directly to the new hymn
      router.replace(`/hymn/${number}`);
    } catch (e) {
      Alert.alert('Error', 'Failed to save the hymn. Please try again.');
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  const tempoNum = parseInt(tempo, 10) || 100;

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Scan Sheet Music',
          headerBackTitle: 'Back',
          headerRight: () => (
            <TouchableOpacity onPress={() => setShowSettings(true)} style={{ paddingRight: 8 }}>
              <Ionicons name="settings-outline" size={22} color={Colors.textLight} />
            </TouchableOpacity>
          ),
        }}
      />

      <ApiKeyModal
        visible={showSettings}
        onClose={() => setShowSettings(false)}
        onSaved={() => isOcrConfigured().then(setOcrConfigured)}
      />

      <KeyboardAvoidingView
        style={sty.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* ── Step 1: Pick image ── */}
        {step === 'pick' && (
          <View style={sty.pickContainer}>
            <View style={sty.pickIcon}>
              <Ionicons name="camera-outline" size={64} color={Colors.primary} />
            </View>
            <Text style={sty.pickTitle}>Scan Sheet Music</Text>
            <Text style={sty.pickSubtitle}>
              {ocrConfigured
                ? 'Take a photo or select an image. AI will automatically transcribe the music notation.'
                : 'Take a photo or select an image of sheet music, then transcribe the notes while viewing the image as reference.'}
            </Text>

            {!ocrConfigured && (
              <TouchableOpacity
                style={sty.setupOcrBtn}
                onPress={() => setShowSettings(true)}
              >
                <Ionicons name="sparkles" size={18} color={Colors.accent} />
                <Text style={sty.setupOcrText}>Set up AI recognition for automatic transcription</Text>
              </TouchableOpacity>
            )}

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

        {/* ── Step 2: Scanning (AI processing) ── */}
        {step === 'scanning' && (
          <View style={sty.scanningContainer}>
            {imageUri && (
              <Image
                source={{ uri: imageUri }}
                style={[sty.scanningImage, { aspectRatio: 1 / imageAspect }]}
                resizeMode="contain"
              />
            )}
            <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: Spacing.lg }} />
            <Text style={sty.scanningText}>{scanStatus}</Text>
            <Text style={sty.scanningHint}>This may take 10–30 seconds…</Text>
          </View>
        )}

        {/* ── Step 3: Transcription (manual edit / review) ── */}
        {step === 'transcribe' && (
          <View style={sty.flex}>
            {/* Editor tabs: Source Image | Score Editor */}
            {imageUri && (
              <View style={sty.editorTabBar}>
                <TouchableOpacity
                  style={[sty.editorTabBtn, activeTab === 'source' && sty.editorTabBtnActive]}
                  onPress={() => setActiveTab('source')}
                >
                  <Ionicons name="image-outline" size={16} color={activeTab === 'source' ? Colors.textLight : Colors.primary} />
                  <Text style={[sty.editorTabText, activeTab === 'source' && sty.editorTabTextActive]}>Source Image</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[sty.editorTabBtn, activeTab === 'score' && sty.editorTabBtnActive]}
                  onPress={() => setActiveTab('score')}
                >
                  <Ionicons name="musical-notes-outline" size={16} color={activeTab === 'score' ? Colors.textLight : Colors.primary} />
                  <Text style={[sty.editorTabText, activeTab === 'score' && sty.editorTabTextActive]}>Score Editor</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Source Image tab */}
            {activeTab === 'source' && imageUri && (
              <ScrollView style={sty.flex} contentContainerStyle={sty.transcribePad}>
                <View style={sty.imageContainer}>
                  <Image
                    source={{ uri: imageUri }}
                    style={[sty.previewImage, { aspectRatio: 1 / imageAspect }]}
                    resizeMode="contain"
                  />
                  <View style={sty.imageActions}>
                    <TouchableOpacity
                      style={sty.changeImageBtn}
                      onPress={() => { setStep('pick'); setImageUri(null); }}
                    >
                      <Ionicons name="refresh" size={16} color={Colors.primary} />
                      <Text style={sty.changeImageText}>Change</Text>
                    </TouchableOpacity>
                    {ocrConfigured && (
                      <TouchableOpacity
                        style={sty.changeImageBtn}
                        onPress={() => runOcr(imageUri)}
                      >
                        <Ionicons name="sparkles" size={16} color={Colors.accent} />
                        <Text style={[sty.changeImageText, { color: Colors.accent }]}>Re-scan</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </ScrollView>
            )}

            {/* Score Editor tab (or only tab if no image) */}
            {(activeTab === 'score' || !imageUri) && (
              <ScrollView style={sty.flex} contentContainerStyle={sty.transcribePad}>
                {/* OCR confidence indicator */}
                {ocrConfidence !== null && (
                  <View style={[sty.confidenceBox, {
                    borderColor: ocrConfidence >= 0.7 ? Colors.success : ocrConfidence >= 0.4 ? Colors.accent : Colors.error,
                  }]}>
                    <Ionicons
                      name={ocrConfidence >= 0.7 ? 'checkmark-circle' : ocrConfidence >= 0.4 ? 'alert-circle' : 'warning'}
                      size={18}
                      color={ocrConfidence >= 0.7 ? Colors.success : ocrConfidence >= 0.4 ? Colors.accent : Colors.error}
                    />
                    <Text style={sty.confidenceText}>
                      AI confidence: {Math.round(ocrConfidence * 100)}% — Review and correct below.
                    </Text>
                  </View>
                )}

                {/* OCR warnings */}
                {ocrWarnings.length > 0 && (
                  <View style={sty.warningsBox}>
                    {ocrWarnings.map((w, i) => (
                      <View key={i} style={sty.warningRow}>
                        <Ionicons name="information-circle" size={14} color={Colors.accent} />
                        <Text style={sty.warningText}>{w}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <Text style={sty.sectionTitle}>
                  {ocrConfidence !== null ? 'Review Transcription' : 'Transcribe from Image'}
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

                {/* Editor mode toggle */}
                <View style={sty.editorToggle}>
                  <TouchableOpacity
                    style={[sty.editorToggleBtn, editorMode === 'staff' && sty.editorToggleBtnActive]}
                    onPress={() => {
                      // Sync text → notes when switching to staff mode
                      if (editorMode === 'text') {
                        setSopranoNotes(parseNoteLine(sopranoText));
                        setAltoNotes(parseNoteLine(altoText));
                        setTenorNotes(parseNoteLine(tenorText));
                        setBassNotes(parseNoteLine(bassText));
                      }
                      setEditorMode('staff');
                    }}
                  >
                    <Ionicons name="create-outline" size={16} color={editorMode === 'staff' ? Colors.textLight : Colors.primary} />
                    <Text style={[sty.editorToggleText, editorMode === 'staff' && sty.editorToggleTextActive]}>Staff Editor</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[sty.editorToggleBtn, editorMode === 'text' && sty.editorToggleBtnActive]}
                    onPress={() => setEditorMode('text')}
                  >
                    <Ionicons name="code-outline" size={16} color={editorMode === 'text' ? Colors.textLight : Colors.primary} />
                    <Text style={[sty.editorToggleText, editorMode === 'text' && sty.editorToggleTextActive]}>Text Input</Text>
                  </TouchableOpacity>
                </View>

                {editorMode === 'staff' ? (
                  /* Interactive staff editor */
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
                ) : (
                  /* Text-based input (original) */
                  <>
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

                    <VoicePreview label="Soprano" text={sopranoText} color={Colors.soprano} tempo={tempoNum} onChangeText={setSopranoText} />
                    <VoicePreview label="Alto" text={altoText} color={Colors.alto} tempo={tempoNum} onChangeText={setAltoText} />
                    <VoicePreview label="Tenor" text={tenorText} color={Colors.tenor} tempo={tempoNum} onChangeText={setTenorText} />
                    <VoicePreview label="Bass" text={bassText} color={Colors.bass} tempo={tempoNum} onChangeText={setBassText} />
                  </>
                )}

                <View style={sty.divider} />

                {/* Score Preview */}
                {previewHymn && (
                  <View style={{ marginBottom: Spacing.md }}>
                    <Text style={sty.sectionTitle}>Score Preview</Text>
                    <View style={sty.scorePreviewCard}>
                      <SheetMusicView
                        hymn={previewHymn}
                        activeParts={activeParts}
                        currentBeat={positionMs}
                        onSeek={handleSeek}
                      />
                    </View>
                  </View>
                )}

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

            {/* Multi-voice playback controls at bottom */}
            {step === 'transcribe' && previewHymn && (
              <View style={sty.playbackArea}>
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
            )}
          </View>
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

  /* Voice preview */
  voicePreviewContainer: {
    marginBottom: Spacing.md,
  },
  voiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: 4,
  },
  voiceDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  voiceLabel: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  noteCountBadge: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  playVoiceBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noteStrip: {
    marginBottom: 6,
    maxHeight: 52,
  },
  noteStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  noteChip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.surface,
  },
  restChip: {
    borderStyle: 'dashed' as any,
    opacity: 0.6,
  },
  noteChipPitch: {
    fontSize: 10,
    fontWeight: '700',
  },
  noteChipDur: {
    fontSize: 8,
    color: Colors.textMuted,
  },
  barMarker: {
    width: 2,
    height: 32,
    backgroundColor: Colors.textMuted,
    marginHorizontal: 2,
    borderRadius: 1,
  },

  /* Warnings */
  warningsBox: {
    backgroundColor: Colors.accent + '15',
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginTop: Spacing.sm,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.accent + '40',
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  warningText: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.text,
    lineHeight: 16,
  },

  /* Pick step */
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
    marginBottom: Spacing.md,
    maxWidth: 320,
  },
  setupOcrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.accent,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  setupOcrText: {
    fontSize: FontSize.sm,
    color: Colors.accent,
    fontWeight: '500',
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

  /* Scanning step */
  scanningContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    backgroundColor: Colors.background,
  },
  scanningImage: {
    width: SCREEN_WIDTH * 0.6,
    borderRadius: BorderRadius.md,
    opacity: 0.6,
  },
  scanningText: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Spacing.md,
  },
  scanningHint: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },

  /* Transcribe step */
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
  imageActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  changeImageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
  confidenceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  confidenceText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 18,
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
    marginBottom: Spacing.md,
  },
  fieldGroup: { marginBottom: Spacing.md },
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
    minHeight: 60,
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
  chipRow: { flexDirection: 'row', gap: Spacing.xs },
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
  chipTextActive: { color: Colors.textLight },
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
  saveBtnDisabled: { opacity: 0.5 },
  saveBtnText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textLight,
  },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalContent: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    maxWidth: 500,
    alignSelf: 'center',
    width: '100%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  modalDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  modalHint: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 4,
    marginBottom: Spacing.md,
  },
  providerRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  providerBtn: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  providerBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '18',
  },
  providerText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  providerTextActive: {
    color: Colors.primary,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  clearBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.error,
  },
  clearBtnText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.error,
  },
  saveKeyBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
  },
  saveKeyBtnText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textLight,
  },
  editorToggle: {
    flexDirection: 'row',
    marginBottom: Spacing.md,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: BorderRadius.lg,
    padding: 3,
  },
  editorToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    gap: 6,
  },
  editorToggleBtnActive: {
    backgroundColor: Colors.primary,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  editorToggleText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.primary,
  },
  editorToggleTextActive: {
    color: Colors.textLight,
  },

  /* Editor tabs (source image / score) */
  editorTabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceAlt,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    borderRadius: BorderRadius.lg,
    padding: 3,
  },
  editorTabBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    gap: 6,
  },
  editorTabBtnActive: {
    backgroundColor: Colors.primary,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  editorTabText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.primary,
  },
  editorTabTextActive: {
    color: Colors.textLight,
  },
  scorePreviewCard: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  playbackArea: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingBottom: 34,
    paddingTop: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
});
