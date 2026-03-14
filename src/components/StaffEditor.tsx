import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Alert,
  Platform,
} from 'react-native';
import Svg, {
  Line,
  Rect,
  Ellipse,
  Path,
  G,
  Circle,
  Text as SvgText,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Note, VoicePart } from '../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { createHymnAudioEngine, HymnAudioEngine } from '../audio/engine';

/* ═══════════════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════════════ */

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const LINE_SP = 10;
const STAFF_H = LINE_SP * 4; // 40px for 5 lines
const STAFF_PAD = 10;
const NOTE_RX = 5.5;
const NOTE_RY = 4;
const STEM_LEN = 28;
const SLOT_W = 36; // horizontal space per beat
const CLEF_W = 30;
const STAFF_TOP = 40; // top margin for above-staff notes
const STAFF_BOTTOM_PAD = 50; // bottom margin for below-staff + pedal markings

const TREBLE_REF = 64; // E4 on bottom line of treble clef
const BASS_REF = 43;   // G2 on bottom line of bass clef

const STAFF_COLOR = Colors.staff;

const VOICE_COLORS: Record<VoicePart, string> = {
  soprano: Colors.soprano,
  alto: Colors.alto,
  tenor: Colors.tenor,
  bass: Colors.bass,
};

/* ═══════════════════════════════════════════════════════════════
   MIDI ↔ DIATONIC HELPERS
   ═══════════════════════════════════════════════════════════════ */

const PC_TO_DIATONIC: Record<number, number> = {
  0: 0, 1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 3,
  7: 4, 8: 4, 9: 5, 10: 5, 11: 6,
};

const DIATONIC_TO_PC = [0, 2, 4, 5, 7, 9, 11];

function midiToDiatonic(midi: number): number {
  const octave = Math.floor(midi / 12) - 1;
  return octave * 7 + PC_TO_DIATONIC[midi % 12];
}

function diatonicToMidi(diatonic: number): number {
  const octave = Math.floor(diatonic / 7);
  const step = ((diatonic % 7) + 7) % 7;
  return (octave + 1) * 12 + DIATONIC_TO_PC[step];
}

function noteY(midi: number, staffTop: number, refMidi: number): number {
  const refD = midiToDiatonic(refMidi);
  const noteD = midiToDiatonic(midi);
  return staffTop + STAFF_H - (noteD - refD) * (LINE_SP / 2);
}

function yToMidi(y: number, staffTop: number, refMidi: number): number {
  const refD = midiToDiatonic(refMidi);
  const diatonic = Math.round(refD + (staffTop + STAFF_H - y) / (LINE_SP / 2));
  return diatonicToMidi(diatonic);
}

function snapY(y: number, staffTop: number): number {
  const halfSpace = LINE_SP / 2;
  const relative = y - staffTop;
  const snapped = Math.round(relative / halfSpace) * halfSpace;
  return staffTop + snapped;
}

const MIDI_NAMES: Record<number, string> = {};
const NOTE_LETTERS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
for (let m = 24; m <= 96; m++) {
  const oct = Math.floor(m / 12) - 1;
  MIDI_NAMES[m] = `${NOTE_LETTERS[m % 12]}${oct}`;
}

/* ═══════════════════════════════════════════════════════════════
   DURATION PALETTE — SVG-DRAWN ICONS (no Unicode)
   Dot is a separate toggle modifier, not baked into duration.
   ═══════════════════════════════════════════════════════════════ */

interface DurationOption {
  label: string;
  beats: number;
}

const DURATION_OPTIONS: DurationOption[] = [
  { label: 'Whole', beats: 4 },
  { label: 'Half', beats: 2 },
  { label: 'Qtr', beats: 1 },
  { label: '8th', beats: 0.5 },
  { label: '16th', beats: 0.25 },
];

/** SVG-drawn note duration icon */
function DurationIcon({ beats, size = 28, color = Colors.text }: { beats: number; size?: number; color?: string }) {
  const s = size;
  const cx = s / 2;
  const headRx = s * 0.2;
  const headRy = s * 0.14;
  const headCy = s * 0.68;
  const stemTop = s * 0.18;
  const stemX = cx + headRx - 0.5;

  const filled = beats <= 1;
  const hasStem = beats < 4;
  const flagCount = beats <= 0.25 ? 2 : beats <= 0.5 ? 1 : 0;

  return (
    <Svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      <Ellipse
        cx={cx}
        cy={headCy}
        rx={headRx}
        ry={headRy}
        fill={filled ? color : 'none'}
        stroke={color}
        strokeWidth={filled ? 0.5 : 1.5}
        rotation={-15}
        origin={`${cx},${headCy}`}
      />
      {hasStem && (
        <Line x1={stemX} y1={headCy} x2={stemX} y2={stemTop} stroke={color} strokeWidth={1.2} />
      )}
      {flagCount >= 1 && (
        <Path
          d={`M${stemX},${stemTop} C${stemX + 3},${stemTop + 4} ${stemX + 7},${stemTop + 7} ${stemX + 6},${stemTop + 12}`}
          stroke={color} strokeWidth={1.2} fill="none"
        />
      )}
      {flagCount >= 2 && (
        <Path
          d={`M${stemX},${stemTop + 5} C${stemX + 3},${stemTop + 9} ${stemX + 7},${stemTop + 12} ${stemX + 6},${stemTop + 17}`}
          stroke={color} strokeWidth={1.2} fill="none"
        />
      )}
    </Svg>
  );
}

/* ═══════════════════════════════════════════════════════════════
   REST SYMBOLS — SVG PER DURATION (on-staff rendering)
   ═══════════════════════════════════════════════════════════════ */

function RestSymbol({ beats, x, staffTop, color }: { beats: number; x: number; staffTop: number; color: string }) {
  const top = staffTop;
  const ls = LINE_SP;

  if (beats >= 4) {
    // Whole rest: hanging rectangle below 2nd line from top
    return <Rect x={x - 5} y={top + ls - 1} width={10} height={ls / 2 + 1} fill={color} />;
  }
  if (beats >= 2) {
    // Half rest: sitting rectangle on top of middle line
    return <Rect x={x - 5} y={top + ls * 2 - ls / 2} width={10} height={ls / 2 + 1} fill={color} />;
  }
  if (beats >= 1) {
    // Quarter rest: zigzag
    const mx = x;
    const y0 = top + ls * 0.5;
    return (
      <Path
        d={`M${mx + 1},${y0} L${mx - 3},${y0 + ls * 0.8} L${mx + 3},${y0 + ls * 1.6} L${mx - 3},${y0 + ls * 2.4} L${mx + 1},${y0 + ls * 3.0}`}
        stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round"
      />
    );
  }
  if (beats >= 0.5) {
    // Eighth rest: angled line + dot
    const bx = x;
    const by = top + ls;
    return (
      <G>
        <Path d={`M${bx + 2},${by} L${bx - 3},${by + ls * 1.5}`} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        <Circle cx={bx + 3} cy={by + 1} r={2} fill={color} />
      </G>
    );
  }
  // Sixteenth rest: angled line + two dots
  const bx = x;
  const by = top + ls * 0.5;
  return (
    <G>
      <Path d={`M${bx + 2},${by} L${bx - 4},${by + ls * 2}`} stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Circle cx={bx + 3} cy={by + 1} r={2} fill={color} />
      <Circle cx={bx + 1} cy={by + ls * 0.7 + 1} r={2} fill={color} />
    </G>
  );
}

/** Small rest icon for the palette button */
function RestIcon({ beats, size = 28, color = Colors.text }: { beats: number; size?: number; color?: string }) {
  const s = size;
  const cx = s / 2;

  if (beats >= 4) {
    return (
      <Svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        <Rect x={cx - 4} y={s * 0.4} width={8} height={4} fill={color} />
        <Line x1={cx - 6} y1={s * 0.4 + 4} x2={cx + 6} y2={s * 0.4 + 4} stroke={color} strokeWidth={0.8} />
      </Svg>
    );
  }
  if (beats >= 2) {
    return (
      <Svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        <Line x1={cx - 6} y1={s * 0.55} x2={cx + 6} y2={s * 0.55} stroke={color} strokeWidth={0.8} />
        <Rect x={cx - 4} y={s * 0.55 - 4} width={8} height={4} fill={color} />
      </Svg>
    );
  }
  if (beats >= 1) {
    return (
      <Svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        <Path d={`M${cx + 1},${s * 0.2} L${cx - 3},${s * 0.35} L${cx + 3},${s * 0.5} L${cx - 3},${s * 0.65} L${cx + 1},${s * 0.8}`} stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </Svg>
    );
  }
  if (beats >= 0.5) {
    return (
      <Svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        <Path d={`M${cx + 2},${s * 0.3} L${cx - 3},${s * 0.7}`} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        <Circle cx={cx + 3} cy={s * 0.32} r={1.8} fill={color} />
      </Svg>
    );
  }
  return (
    <Svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      <Path d={`M${cx + 2},${s * 0.2} L${cx - 4},${s * 0.7}`} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      <Circle cx={cx + 3} cy={s * 0.22} r={1.8} fill={color} />
      <Circle cx={cx + 1} cy={s * 0.38} r={1.8} fill={color} />
    </Svg>
  );
}

/* ═══════════════════════════════════════════════════════════════
   AUTO-BARLINE COMPUTATION
   Automatically inserts barlines based on time signature + note
   durations. No manual barline tool needed.
   ═══════════════════════════════════════════════════════════════ */

function computeAutoBarlines(notes: Note[], beatsPerMeasure: number): boolean[] {
  const bars: boolean[] = new Array(notes.length).fill(false);
  if (notes.length === 0 || beatsPerMeasure <= 0) return bars;

  let accumulated = 0;
  for (let i = 0; i < notes.length; i++) {
    if (i > 0 && accumulated >= beatsPerMeasure - 0.001) {
      bars[i] = true;
      accumulated = 0;
    }
    accumulated += notes[i].duration;
  }
  return bars;
}

/* ═══════════════════════════════════════════════════════════════
   BEAM GROUP COMPUTATION
   Groups consecutive 8ths/16ths within the same measure.
   ═══════════════════════════════════════════════════════════════ */

interface BeamGroupInfo {
  startIdx: number;
  endIdx: number;
  notes: { idx: number; x: number; y: number; duration: number }[];
}

function collectBeamGroups(
  notes: Note[],
  positions: { x: number; y: number }[],
  autoBarlines: boolean[],
): BeamGroupInfo[] {
  const groups: BeamGroupInfo[] = [];
  let current: BeamGroupInfo | null = null;

  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    const isBeamable = !n.isRest && n.duration <= 0.5;
    const isMeasureStart = autoBarlines[i];

    if (isBeamable && !isMeasureStart && current) {
      current.endIdx = i;
      current.notes.push({ idx: i, x: positions[i].x, y: positions[i].y, duration: n.duration });
    } else if (isBeamable) {
      if (current && current.notes.length >= 2) groups.push(current);
      current = {
        startIdx: i,
        endIdx: i,
        notes: [{ idx: i, x: positions[i].x, y: positions[i].y, duration: n.duration }],
      };
    } else {
      if (current && current.notes.length >= 2) groups.push(current);
      current = null;
    }
  }
  if (current && current.notes.length >= 2) groups.push(current);
  return groups;
}

/* ═══════════════════════════════════════════════════════════════
   TOOL MODE
   ═══════════════════════════════════════════════════════════════ */

type ToolMode = 'note' | 'rest' | 'eraser' | 'tie' | 'triplet' | 'pedal';

interface ToolOption {
  mode: ToolMode;
  icon: string;
  label: string;
}

const TOOLS: ToolOption[] = [
  { mode: 'note', icon: 'musical-note', label: 'Note' },
  { mode: 'rest', icon: 'remove-outline', label: 'Rest' },
  { mode: 'eraser', icon: 'trash-outline', label: 'Erase' },
  { mode: 'tie', icon: 'link-outline', label: 'Tie' },
  { mode: 'triplet', icon: 'git-merge-outline', label: '3-plet' },
  { mode: 'pedal', icon: 'footsteps-outline', label: 'Pedal' },
];

/* ═══════════════════════════════════════════════════════════════
   STAFF EDITOR COMPONENT
   ═══════════════════════════════════════════════════════════════ */

interface StaffEditorProps {
  voicePart: VoicePart;
  notes: Note[];
  onNotesChange: (notes: Note[]) => void;
  clef: 'treble' | 'bass';
  tempo: number;
  color: string;
  timeSignature?: string;
}

export function StaffEditor({
  voicePart,
  notes,
  onNotesChange,
  clef,
  tempo,
  color,
  timeSignature = '4/4',
}: StaffEditorProps) {
  const [selectedDuration, setSelectedDuration] = useState(1);
  const [dotted, setDotted] = useState(false);
  const [tool, setTool] = useState<ToolMode>('note');
  const [selectedNoteIdx, setSelectedNoteIdx] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [playingIdx, setPlayingIdx] = useState(-1);
  const engineRef = useRef<HymnAudioEngine | null>(null);
  const tripletCounterRef = useRef(0);

  const refMidi = clef === 'treble' ? TREBLE_REF : BASS_REF;

  // Parse time signature → beats per measure (in quarter-note beats)
  const beatsPerMeasure = useMemo(() => {
    const parts = timeSignature.split('/');
    if (parts.length === 2) {
      const num = parseInt(parts[0], 10);
      const denom = parseInt(parts[1], 10);
      return num * (4 / denom);
    }
    return 4;
  }, [timeSignature]);

  const effectiveDuration = dotted ? selectedDuration * 1.5 : selectedDuration;

  useEffect(() => {
    return () => { engineRef.current?.unload(); };
  }, []);

  const totalBeats = useMemo(() => notes.reduce((sum, n) => sum + n.duration, 0), [notes]);

  const autoBarlines = useMemo(() => computeAutoBarlines(notes, beatsPerMeasure), [notes, beatsPerMeasure]);

  const staffWidth = Math.max(
    SCREEN_WIDTH - Spacing.md * 2,
    CLEF_W + (totalBeats + 4) * SLOT_W + STAFF_PAD * 2
  );

  const svgHeight = STAFF_TOP + STAFF_H + STAFF_BOTTOM_PAD;

  const notePositions = useMemo(() => {
    const positions: { x: number; y: number; beatOffset: number }[] = [];
    let beatOffset = 0;
    for (const n of notes) {
      const x = CLEF_W + STAFF_PAD + beatOffset * SLOT_W + NOTE_RX;
      const y = n.isRest ? STAFF_TOP + STAFF_H / 2 : noteY(n.midi, STAFF_TOP, refMidi);
      positions.push({ x, y, beatOffset });
      beatOffset += n.duration;
    }
    return positions;
  }, [notes, refMidi]);

  const beamGroups = useMemo(
    () => collectBeamGroups(notes, notePositions, autoBarlines),
    [notes, notePositions, autoBarlines],
  );

  const beamedNotes = useMemo(() => {
    const set = new Set<number>();
    for (const g of beamGroups) for (const n of g.notes) set.add(n.idx);
    return set;
  }, [beamGroups]);

  const stemUp = voicePart === 'soprano' || voicePart === 'tenor';

  /* ——— TAP HANDLER ——— */
  const handleStaffTap = useCallback((touchX: number, touchY: number) => {
    const findClosest = (tolerance = 20): number => {
      let closest = -1;
      let minDist = tolerance;
      for (let i = 0; i < notePositions.length; i++) {
        const dx = touchX - notePositions[i].x;
        const dy = touchY - notePositions[i].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDist) { minDist = dist; closest = i; }
      }
      return closest;
    };

    if (tool === 'eraser') {
      const closest = findClosest();
      if (closest >= 0) {
        const newNotes = [...notes];
        newNotes.splice(closest, 1);
        onNotesChange(newNotes);
        setSelectedNoteIdx(null);
      }
      return;
    }

    if (tool === 'tie') {
      const closest = findClosest();
      if (closest < 0) return;
      if (selectedNoteIdx !== null && selectedNoteIdx !== closest && closest > selectedNoteIdx) {
        const span = closest - selectedNoteIdx;
        const newNotes = [...notes];
        newNotes[selectedNoteIdx] = { ...newNotes[selectedNoteIdx], tieToNext: true, tieSpan: span };
        onNotesChange(newNotes);
        setSelectedNoteIdx(null);
      } else {
        if (notes[closest].tieToNext) {
          const newNotes = [...notes];
          newNotes[closest] = { ...newNotes[closest], tieToNext: false, tieSpan: undefined };
          onNotesChange(newNotes);
        } else {
          setSelectedNoteIdx(closest);
        }
      }
      return;
    }

    if (tool === 'triplet') {
      const closest = findClosest();
      if (closest < 0 || closest + 2 >= notes.length) {
        Alert.alert('Triplet', 'Tap on the first of three consecutive notes to create a triplet.');
        return;
      }
      const newNotes = [...notes];
      if (newNotes[closest].tripletGroup) {
        const oldGid = newNotes[closest].tripletGroup;
        for (let i = 0; i < newNotes.length; i++) {
          if (newNotes[i].tripletGroup === oldGid) newNotes[i] = { ...newNotes[i], tripletGroup: undefined };
        }
      } else {
        const gid = ++tripletCounterRef.current;
        for (let j = 0; j < 3; j++) newNotes[closest + j] = { ...newNotes[closest + j], tripletGroup: gid };
      }
      onNotesChange(newNotes);
      return;
    }

    if (tool === 'pedal') {
      let closest = -1;
      let minDist = 25;
      for (let i = 0; i < notePositions.length; i++) {
        if (Math.abs(touchX - notePositions[i].x) < minDist) {
          minDist = Math.abs(touchX - notePositions[i].x);
          closest = i;
        }
      }
      if (closest >= 0) {
        const newNotes = [...notes];
        const n = newNotes[closest];
        const next: 'start' | 'end' | undefined = !n.pedal ? 'start' : n.pedal === 'start' ? 'end' : undefined;
        newNotes[closest] = { ...n, pedal: next };
        onNotesChange(newNotes);
      }
      return;
    }

    // Check existing note hit
    for (let i = 0; i < notePositions.length; i++) {
      const dx = touchX - notePositions[i].x;
      const dy = touchY - notePositions[i].y;
      if (Math.abs(dx) < NOTE_RX + 4 && Math.abs(dy) < NOTE_RY + 6) {
        if (tool === 'note') {
          const newMidi = yToMidi(snapY(touchY, STAFF_TOP), STAFF_TOP, refMidi);
          if (newMidi >= 24 && newMidi <= 96) {
            const newNotes = [...notes];
            newNotes[i] = { ...newNotes[i], midi: newMidi, isRest: false };
            onNotesChange(newNotes);
          }
        }
        setSelectedNoteIdx(i);
        return;
      }
    }

    // Insert new note/rest
    let insertIdx = notes.length;
    for (let i = 0; i < notePositions.length; i++) {
      if (touchX < notePositions[i].x) { insertIdx = i; break; }
    }

    if (tool === 'note') {
      const snappedY = snapY(touchY, STAFF_TOP);
      const midi = yToMidi(snappedY, STAFF_TOP, refMidi);
      if (midi < 24 || midi > 96) return;
      const newNote: Note = { midi, duration: effectiveDuration, isRest: false };
      const newNotes = [...notes];
      newNotes.splice(insertIdx, 0, newNote);
      onNotesChange(newNotes);
      setSelectedNoteIdx(insertIdx);
    } else if (tool === 'rest') {
      const newNote: Note = { midi: 0, duration: effectiveDuration, isRest: true };
      const newNotes = [...notes];
      newNotes.splice(insertIdx, 0, newNote);
      onNotesChange(newNotes);
    }
  }, [tool, effectiveDuration, notes, notePositions, refMidi, onNotesChange, selectedNoteIdx]);

  const changeSelectedDuration = useCallback((beats: number) => {
    setSelectedDuration(beats);
    if (selectedNoteIdx !== null && selectedNoteIdx < notes.length) {
      const dur = dotted ? beats * 1.5 : beats;
      const newNotes = [...notes];
      newNotes[selectedNoteIdx] = { ...newNotes[selectedNoteIdx], duration: dur };
      onNotesChange(newNotes);
    }
  }, [selectedNoteIdx, notes, onNotesChange, dotted]);

  const toggleDot = useCallback(() => {
    setDotted(prev => {
      const newDotted = !prev;
      if (selectedNoteIdx !== null && selectedNoteIdx < notes.length) {
        const dur = newDotted ? selectedDuration * 1.5 : selectedDuration;
        const newNotes = [...notes];
        newNotes[selectedNoteIdx] = { ...newNotes[selectedNoteIdx], duration: dur };
        onNotesChange(newNotes);
      }
      return newDotted;
    });
  }, [selectedNoteIdx, notes, onNotesChange, selectedDuration]);

  const handleDrag = useCallback((touchY: number) => {
    if (selectedNoteIdx === null || selectedNoteIdx >= notes.length) return;
    const note = notes[selectedNoteIdx];
    if (note.isRest) return;
    const snappedY = snapY(touchY, STAFF_TOP);
    const newMidi = yToMidi(snappedY, STAFF_TOP, refMidi);
    if (newMidi < 24 || newMidi > 96 || newMidi === note.midi) return;
    const newNotes = [...notes];
    newNotes[selectedNoteIdx] = { ...newNotes[selectedNoteIdx], midi: newMidi };
    onNotesChange(newNotes);
  }, [selectedNoteIdx, notes, refMidi, onNotesChange]);

  /* ——— PLAYBACK ——— */
  const playVoice = useCallback(async () => {
    if (notes.length === 0) return;
    if (playing) { await engineRef.current?.stop(); setPlaying(false); setPlayingIdx(-1); return; }

    const engine = createHymnAudioEngine();
    engineRef.current = engine;
    const dummyParts: Record<VoicePart, { notes: Note[] }> = {
      soprano: { notes: voicePart === 'soprano' ? notes : [] },
      alto: { notes: voicePart === 'alto' ? notes : [] },
      tenor: { notes: voicePart === 'tenor' ? notes : [] },
      bass: { notes: voicePart === 'bass' ? notes : [] },
    };
    const activeMap = { soprano: voicePart === 'soprano', alto: voicePart === 'alto', tenor: voicePart === 'tenor', bass: voicePart === 'bass' };

    try {
      await engine.prepare(dummyParts, activeMap, tempo);
      const bps = tempo / 60;
      const beatPositions: number[] = [];
      let b = 0;
      for (const n of notes) { beatPositions.push(b); b += n.duration; }
      engine.onStatusUpdate((posMs, isPlaying) => {
        if (!isPlaying) { setPlaying(false); setPlayingIdx(-1); return; }
        setPlaying(true);
        const currentBeat = (posMs / 1000) * bps;
        let idx = -1;
        for (let i = beatPositions.length - 1; i >= 0; i--) {
          if (currentBeat >= beatPositions[i] - 0.01) { idx = i; break; }
        }
        setPlayingIdx(idx);
      });
      await engine.play();
      setPlaying(true);
    } catch (e) { console.warn('Preview play failed:', e); }
  }, [notes, playing, voicePart, tempo]);

  /* ——— LEDGER LINES ——— */
  const renderLedgerLines = (x: number, y: number) => {
    const els: React.ReactElement[] = [];
    const top = STAFF_TOP;
    const bottom = STAFF_TOP + STAFF_H;
    const w = NOTE_RX * 2 + 6;
    if (y < top - 1) {
      for (let ly = top - LINE_SP; ly >= y - 1; ly -= LINE_SP)
        els.push(<Line key={`la${ly}`} x1={x - w / 2} y1={ly} x2={x + w / 2} y2={ly} stroke={STAFF_COLOR} strokeWidth={0.8} />);
    }
    if (y > bottom + 1) {
      for (let ly = bottom + LINE_SP; ly <= y + 1; ly += LINE_SP)
        els.push(<Line key={`lb${ly}`} x1={x - w / 2} y1={ly} x2={x + w / 2} y2={ly} stroke={STAFF_COLOR} strokeWidth={0.8} />);
    }
    return els;
  };

  /* ═══════════════════════════════════════════════════════════
     RENDER
     ═══════════════════════════════════════════════════════════ */

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.voiceDot, { backgroundColor: color }]} />
        <Text style={styles.voiceLabel}>{voicePart.charAt(0).toUpperCase() + voicePart.slice(1)}</Text>
        <Text style={styles.noteCount}>{notes.length} notes</Text>
        {notes.length > 0 && (
          <TouchableOpacity onPress={playVoice} style={[styles.playBtn, { borderColor: color }]}>
            <Ionicons name={playing ? 'stop' : 'play'} size={16} color={color} />
          </TouchableOpacity>
        )}
      </View>

      {/* Tools */}
      <View style={styles.toolRow}>
        {TOOLS.map(t => (
          <TouchableOpacity
            key={t.mode}
            style={[styles.toolBtn, tool === t.mode && { backgroundColor: color + '25', borderColor: color }]}
            onPress={() => setTool(t.mode)}
          >
            <Ionicons name={t.icon as any} size={16} color={tool === t.mode ? color : Colors.textMuted} />
            <Text style={[styles.toolLabel, tool === t.mode && { color }]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Duration palette */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.durRow}>
        <View style={styles.durRowInner}>
          {DURATION_OPTIONS.map(d => {
            const isActive = selectedDuration === d.beats;
            const iconColor = isActive ? Colors.textLight : Colors.text;
            return (
              <TouchableOpacity
                key={d.beats}
                style={[styles.durBtn, isActive && { backgroundColor: color, borderColor: color }]}
                onPress={() => changeSelectedDuration(d.beats)}
              >
                {tool === 'rest' ? (
                  <RestIcon beats={d.beats} size={24} color={iconColor} />
                ) : (
                  <DurationIcon beats={d.beats} size={24} color={iconColor} />
                )}
                <Text style={[styles.durLabel, isActive && { color: Colors.textLight }]}>{d.label}</Text>
              </TouchableOpacity>
            );
          })}
          {/* Dot toggle */}
          <TouchableOpacity
            style={[styles.durBtn, dotted && { backgroundColor: color, borderColor: color }]}
            onPress={toggleDot}
          >
            <Text style={[styles.dotIcon, dotted && { color: Colors.textLight }]}>•</Text>
            <Text style={[styles.durLabel, dotted && { color: Colors.textLight }]}>Dot</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Staff canvas */}
      <ScrollView horizontal showsHorizontalScrollIndicator style={styles.staffScroll}>
        <View
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => selectedNoteIdx !== null}
          onResponderGrant={e => handleStaffTap(e.nativeEvent.locationX, e.nativeEvent.locationY)}
          onResponderMove={e => handleDrag(e.nativeEvent.locationY)}
          onResponderRelease={() => {}}
        >
          <Svg width={staffWidth} height={svgHeight}>
            {/* Staff lines */}
            {[0, 1, 2, 3, 4].map(i => (
              <Line key={`sl${i}`} x1={STAFF_PAD} y1={STAFF_TOP + i * LINE_SP} x2={staffWidth - STAFF_PAD} y2={STAFF_TOP + i * LINE_SP} stroke={STAFF_COLOR} strokeWidth={0.7} />
            ))}

            {/* Clef (Unicode — NEVER replace with SVG paths) */}
            {clef === 'treble'
              ? <TrebleClefEditor x={STAFF_PAD + CLEF_W / 2} staffTop={STAFF_TOP} />
              : <BassClefEditor x={STAFF_PAD + CLEF_W / 2} staffTop={STAFF_TOP} />}

            {/* Auto barlines */}
            {notes.map((_, i) => {
              if (!autoBarlines[i] || !notePositions[i]) return null;
              const bx = notePositions[i].x - SLOT_W * notes[i].duration / 2 - 4;
              return <Line key={`bar-${i}`} x1={bx} y1={STAFF_TOP} x2={bx} y2={STAFF_TOP + STAFF_H} stroke={STAFF_COLOR} strokeWidth={0.8} />;
            })}

            {/* Notes & Rests */}
            {notes.map((note, i) => {
              const pos = notePositions[i];
              if (!pos) return null;
              const isSelected = i === selectedNoteIdx;
              const isPlaying_ = i === playingIdx;
              const noteColor = isPlaying_ ? Colors.highlight : isSelected ? color : STAFF_COLOR;
              const fillColor = isSelected ? color + '40' : undefined;

              if (note.isRest) {
                return (
                  <G key={`rest-${i}`}>
                    {isSelected && (
                      <Rect x={pos.x - NOTE_RX - 4} y={STAFF_TOP - 2} width={NOTE_RX * 2 + 8} height={STAFF_H + 4} fill={color + '15'} rx={3} />
                    )}
                    <RestSymbol beats={note.duration} x={pos.x} staffTop={STAFF_TOP} color={noteColor} />
                    {note.pedal && (
                      <SvgText x={pos.x} y={STAFF_TOP + STAFF_H + 18} fontSize={12} fontWeight="bold" fill={noteColor} textAnchor="middle" fontFamily="serif" fontStyle="italic">
                        {note.pedal === 'start' ? 'Ped.' : '*'}
                      </SvgText>
                    )}
                  </G>
                );
              }

              const filled = note.duration <= 1.5; // quarter/eighth/16th + dotted-quarter
              const hasStem = note.duration < 4;
              const stemX = stemUp ? pos.x + NOTE_RX - 0.5 : pos.x - NOTE_RX + 0.5;
              const stemEndY = stemUp ? pos.y - STEM_LEN : pos.y + STEM_LEN;
              const isInBeamGroup = beamedNotes.has(i);
              const isDotted = [3, 1.5, 0.75, 6].includes(note.duration);

              return (
                <G key={`note-${i}`}>
                  {(isSelected || isPlaying_) && (
                    <Rect x={pos.x - NOTE_RX - 4} y={STAFF_TOP - 2} width={NOTE_RX * 2 + 8} height={STAFF_H + 4} fill={isPlaying_ ? Colors.highlight + '30' : color + '15'} rx={3} />
                  )}
                  {renderLedgerLines(pos.x, pos.y)}

                  {/* Head */}
                  <Ellipse cx={pos.x} cy={pos.y} rx={NOTE_RX} ry={NOTE_RY} fill={filled ? noteColor : (fillColor || 'none')} stroke={noteColor} strokeWidth={filled ? 0.6 : 1.5} rotation={-15} origin={`${pos.x},${pos.y}`} />

                  {/* Stem */}
                  {hasStem && <Line x1={stemX} y1={pos.y} x2={stemX} y2={stemEndY} stroke={noteColor} strokeWidth={1.2} />}

                  {/* Flags (only when not beamed) */}
                  {!isInBeamGroup && note.duration <= 0.5 && (
                    <Path d={(() => { const fy = stemEndY; const dir = stemUp ? 1 : -1; return `M${stemX},${fy} C${stemX + 3},${fy + 4 * dir} ${stemX + 9},${fy + 7 * dir} ${stemX + 8},${fy + 14 * dir} C${stemX + 7},${fy + 12 * dir} ${stemX + 3},${fy + 10 * dir} ${stemX},${fy + 8 * dir} Z`; })()} fill={noteColor} />
                  )}
                  {!isInBeamGroup && note.duration <= 0.25 && (
                    <Path d={(() => { const fy = stemEndY + (stemUp ? 8 : -8); const dir = stemUp ? 1 : -1; return `M${stemX},${fy} C${stemX + 3},${fy + 4 * dir} ${stemX + 9},${fy + 7 * dir} ${stemX + 8},${fy + 14 * dir} C${stemX + 7},${fy + 12 * dir} ${stemX + 3},${fy + 10 * dir} ${stemX},${fy + 8 * dir} Z`; })()} fill={noteColor} />
                  )}

                  {/* Dot */}
                  {isDotted && <Circle cx={pos.x + NOTE_RX + 4} cy={pos.y - 1} r={1.8} fill={noteColor} />}

                  {/* Tie (dynamic span) */}
                  {note.tieToNext && (() => {
                    const span = note.tieSpan || 1;
                    const endIdx = i + span;
                    if (endIdx < notes.length && notePositions[endIdx]) {
                      const nx = notePositions[endIdx].x;
                      const x1t = pos.x + NOTE_RX;
                      const x2t = nx - NOTE_RX;
                      const my = pos.y + (stemUp ? NOTE_RY + 4 : -NOTE_RY - 4);
                      const bulge = stemUp ? 6 : -6;
                      return <Path d={`M${x1t},${my} Q${(x1t + x2t) / 2},${my + bulge} ${x2t},${my}`} stroke={noteColor} strokeWidth={1.4} fill="none" />;
                    }
                    return null;
                  })()}

                  {/* Pedal mark */}
                  {note.pedal && (
                    <SvgText x={pos.x} y={STAFF_TOP + STAFF_H + 18} fontSize={12} fontWeight="bold" fill={noteColor} textAnchor="middle" fontFamily="serif" fontStyle="italic">
                      {note.pedal === 'start' ? 'Ped.' : '*'}
                    </SvgText>
                  )}

                  {/* Pitch label (selected) */}
                  {isSelected && (
                    <SvgText x={pos.x} y={stemUp ? pos.y + NOTE_RY + 12 : pos.y - NOTE_RY - 5} fontSize={8} fontWeight="bold" fill={color} textAnchor="middle">
                      {MIDI_NAMES[note.midi] || `M${note.midi}`}
                    </SvgText>
                  )}
                </G>
              );
            })}

            {/* Beam groups */}
            {beamGroups.map((group, gi) => {
              const first = group.notes[0];
              const last = group.notes[group.notes.length - 1];
              const beamY = stemUp
                ? Math.min(...group.notes.map(n => n.y)) - STEM_LEN
                : Math.max(...group.notes.map(n => n.y)) + STEM_LEN;

              return (
                <G key={`beam-${gi}`}>
                  {/* Adjusted stems */}
                  {group.notes.map((n, ni) => {
                    const sx = stemUp ? n.x + NOTE_RX - 0.5 : n.x - NOTE_RX + 0.5;
                    return <Line key={`bs-${gi}-${ni}`} x1={sx} y1={n.y} x2={sx} y2={beamY} stroke={STAFF_COLOR} strokeWidth={1.2} />;
                  })}

                  {/* Primary beam */}
                  <Line
                    x1={stemUp ? first.x + NOTE_RX - 0.5 : first.x - NOTE_RX + 0.5}
                    y1={beamY}
                    x2={stemUp ? last.x + NOTE_RX - 0.5 : last.x - NOTE_RX + 0.5}
                    y2={beamY}
                    stroke={STAFF_COLOR}
                    strokeWidth={2.5}
                  />

                  {/* Secondary beam (16th) */}
                  {group.notes.some(n => n.duration <= 0.25) && (() => {
                    const els: React.ReactElement[] = [];
                    let runStart = -1;
                    for (let ni = 0; ni < group.notes.length; ni++) {
                      const is16 = group.notes[ni].duration <= 0.25;
                      if (is16 && runStart < 0) runStart = ni;
                      if ((!is16 || ni === group.notes.length - 1) && runStart >= 0) {
                        const endNi = is16 ? ni : ni - 1;
                        const secondBeamY = stemUp ? beamY + 4 : beamY - 4;
                        if (endNi > runStart) {
                          const sx1 = stemUp ? group.notes[runStart].x + NOTE_RX - 0.5 : group.notes[runStart].x - NOTE_RX + 0.5;
                          const sx2 = stemUp ? group.notes[endNi].x + NOTE_RX - 0.5 : group.notes[endNi].x - NOTE_RX + 0.5;
                          els.push(<Line key={`b2-${gi}-${runStart}`} x1={sx1} y1={secondBeamY} x2={sx2} y2={secondBeamY} stroke={STAFF_COLOR} strokeWidth={2.5} />);
                        } else {
                          const sx1 = stemUp ? group.notes[runStart].x + NOTE_RX - 0.5 : group.notes[runStart].x - NOTE_RX + 0.5;
                          const stubDir = runStart > 0 ? -1 : 1;
                          els.push(<Line key={`b2s-${gi}-${runStart}`} x1={sx1} y1={secondBeamY} x2={sx1 + stubDir * 8} y2={secondBeamY} stroke={STAFF_COLOR} strokeWidth={2.5} />);
                        }
                        runStart = -1;
                      }
                    }
                    return els;
                  })()}
                </G>
              );
            })}

            {/* Triplet brackets */}
            {(() => {
              const rendered = new Set<number>();
              const els: React.ReactElement[] = [];
              for (let i = 0; i < notes.length; i++) {
                const gid = notes[i].tripletGroup;
                if (!gid || rendered.has(gid)) continue;
                rendered.add(gid);
                const indices: number[] = [];
                for (let j = 0; j < notes.length; j++) {
                  if (notes[j].tripletGroup === gid) indices.push(j);
                }
                if (indices.length < 2) continue;
                const firstPos = notePositions[indices[0]];
                const lastPos = notePositions[indices[indices.length - 1]];
                if (!firstPos || !lastPos) continue;
                const bracketY = stemUp
                  ? Math.min(...indices.map(j => notePositions[j]?.y ?? STAFF_TOP)) - STEM_LEN - 8
                  : Math.max(...indices.map(j => notePositions[j]?.y ?? STAFF_TOP + STAFF_H)) + STEM_LEN + 8;
                const endDir = stemUp ? -4 : 4;
                els.push(
                  <G key={`triplet-${gid}`}>
                    <Line x1={firstPos.x} y1={bracketY + endDir} x2={firstPos.x} y2={bracketY} stroke={color} strokeWidth={1} />
                    <Line x1={firstPos.x} y1={bracketY} x2={(firstPos.x + lastPos.x) / 2 - 6} y2={bracketY} stroke={color} strokeWidth={1} />
                    <SvgText x={(firstPos.x + lastPos.x) / 2} y={bracketY + (stemUp ? -1 : 5)} fontSize={9} fontWeight="bold" fill={color} textAnchor="middle">3</SvgText>
                    <Line x1={(firstPos.x + lastPos.x) / 2 + 6} y1={bracketY} x2={lastPos.x} y2={bracketY} stroke={color} strokeWidth={1} />
                    <Line x1={lastPos.x} y1={bracketY} x2={lastPos.x} y2={bracketY + endDir} stroke={color} strokeWidth={1} />
                  </G>
                );
              }
              return els;
            })()}

            {/* Ghost note */}
            {notes.length > 0 && (
              <Ellipse cx={CLEF_W + STAFF_PAD + totalBeats * SLOT_W + NOTE_RX} cy={STAFF_TOP + STAFF_H / 2} rx={NOTE_RX} ry={NOTE_RY} fill="none" stroke={Colors.border} strokeWidth={1} strokeDasharray="3,3" rotation={-15} origin={`${CLEF_W + STAFF_PAD + totalBeats * SLOT_W + NOTE_RX},${STAFF_TOP + STAFF_H / 2}`} />
            )}
          </Svg>
        </View>
      </ScrollView>

      {/* Selected note info */}
      {selectedNoteIdx !== null && selectedNoteIdx < notes.length && (
        <View style={[styles.selectionInfo, { borderColor: color }]}>
          <Text style={styles.selectionText}>
            {notes[selectedNoteIdx].isRest
              ? `Rest • ${notes[selectedNoteIdx].duration} beat${notes[selectedNoteIdx].duration !== 1 ? 's' : ''}`
              : `${MIDI_NAMES[notes[selectedNoteIdx].midi] || 'Note'} • ${notes[selectedNoteIdx].duration} beat${notes[selectedNoteIdx].duration !== 1 ? 's' : ''}`}
            {notes[selectedNoteIdx].tripletGroup ? ' (triplet)' : ''}
            {notes[selectedNoteIdx].pedal ? ` [Ped:${notes[selectedNoteIdx].pedal}]` : ''}
          </Text>
          <View style={styles.selectionActions}>
            {!notes[selectedNoteIdx].isRest && (
              <>
                <TouchableOpacity style={styles.pitchBtn} onPress={() => {
                  const n = notes[selectedNoteIdx]; const d = midiToDiatonic(n.midi); const newMidi = diatonicToMidi(d + 1);
                  if (newMidi <= 96) { const nn = [...notes]; nn[selectedNoteIdx] = { ...n, midi: newMidi }; onNotesChange(nn); }
                }}>
                  <Ionicons name="chevron-up" size={18} color={color} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.pitchBtn} onPress={() => {
                  const n = notes[selectedNoteIdx]; const d = midiToDiatonic(n.midi); const newMidi = diatonicToMidi(d - 1);
                  if (newMidi >= 24) { const nn = [...notes]; nn[selectedNoteIdx] = { ...n, midi: newMidi }; onNotesChange(nn); }
                }}>
                  <Ionicons name="chevron-down" size={18} color={color} />
                </TouchableOpacity>
              </>
            )}
            <TouchableOpacity style={styles.pitchBtn} onPress={() => {
              const nn = [...notes]; nn.splice(selectedNoteIdx, 1); onNotesChange(nn); setSelectedNoteIdx(null);
            }}>
              <Ionicons name="trash-outline" size={16} color={Colors.error} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.pitchBtn} onPress={() => setSelectedNoteIdx(null)}>
              <Ionicons name="checkmark" size={16} color={Colors.success} />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
   CLEF SYMBOLS (Unicode — NEVER replace with SVG <Path>)
   ═══════════════════════════════════════════════════════════════ */

function TrebleClefEditor({ x, staffTop }: { x: number; staffTop: number }) {
  const fontSize = Platform.select({ android: LINE_SP * 5.8, default: LINE_SP * 8.7 });
  const staffBottom = staffTop + STAFF_H;
  const yAdjust = Platform.select({ android: LINE_SP * 1.2, default: 0 });
  return (
    <SvgText x={x} y={staffBottom + yAdjust} fontSize={fontSize} fill={STAFF_COLOR} textAnchor="middle" fontFamily="serif">
      {'\u{1D11E}'}
    </SvgText>
  );
}

function BassClefEditor({ x, staffTop }: { x: number; staffTop: number }) {
  const fontSize = Platform.select({ android: LINE_SP * 3.4, default: LINE_SP * 5.1 });
  const yAdjust = Platform.select({ android: LINE_SP * 0.5, default: 0 });
  return (
    <SvgText x={x} y={staffTop + yAdjust} fontSize={fontSize} fill={STAFF_COLOR} textAnchor="middle" fontFamily="serif" alignmentBaseline="hanging">
      {'\u{1D122}'}
    </SvgText>
  );
}

/* ═══════════════════════════════════════════════════════════════
   COMBINED 4-VOICE EDITOR
   ═══════════════════════════════════════════════════════════════ */

interface FourVoiceEditorProps {
  sopranoNotes: Note[];
  altoNotes: Note[];
  tenorNotes: Note[];
  bassNotes: Note[];
  onSopranoChange: (notes: Note[]) => void;
  onAltoChange: (notes: Note[]) => void;
  onTenorChange: (notes: Note[]) => void;
  onBassChange: (notes: Note[]) => void;
  tempo: number;
  timeSignature?: string;
}

export function FourVoiceEditor({
  sopranoNotes, altoNotes, tenorNotes, bassNotes,
  onSopranoChange, onAltoChange, onTenorChange, onBassChange,
  tempo, timeSignature = '4/4',
}: FourVoiceEditorProps) {
  const [expandedVoice, setExpandedVoice] = useState<VoicePart>('soprano');

  return (
    <View>
      <View style={styles.voiceTabs}>
        {(['soprano', 'alto', 'tenor', 'bass'] as VoicePart[]).map(part => {
          const count = { soprano: sopranoNotes, alto: altoNotes, tenor: tenorNotes, bass: bassNotes }[part].length;
          return (
            <TouchableOpacity
              key={part}
              style={[styles.voiceTab, expandedVoice === part && { backgroundColor: VOICE_COLORS[part] + '20', borderBottomColor: VOICE_COLORS[part] }]}
              onPress={() => setExpandedVoice(part)}
            >
              <View style={[styles.tabDot, { backgroundColor: VOICE_COLORS[part] }]} />
              <Text style={[styles.tabLabel, expandedVoice === part && { color: VOICE_COLORS[part], fontWeight: '700' }]}>
                {part.charAt(0).toUpperCase() + part.slice(1)}
              </Text>
              <Text style={styles.tabCount}>{count}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <StaffEditor
        voicePart={expandedVoice}
        notes={expandedVoice === 'soprano' ? sopranoNotes : expandedVoice === 'alto' ? altoNotes : expandedVoice === 'tenor' ? tenorNotes : bassNotes}
        onNotesChange={expandedVoice === 'soprano' ? onSopranoChange : expandedVoice === 'alto' ? onAltoChange : expandedVoice === 'tenor' ? onTenorChange : onBassChange}
        clef={expandedVoice === 'tenor' || expandedVoice === 'bass' ? 'bass' : 'treble'}
        tempo={tempo}
        color={VOICE_COLORS[expandedVoice]}
        timeSignature={timeSignature}
      />
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════════════ */

const styles = StyleSheet.create({
  container: { marginBottom: Spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: 6 },
  voiceDot: { width: 10, height: 10, borderRadius: 5 },
  voiceLabel: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text, flex: 1 },
  noteCount: { fontSize: FontSize.xs, color: Colors.textMuted, backgroundColor: Colors.surfaceAlt, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  playBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.surfaceAlt, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  toolRow: { flexDirection: 'row', gap: 4, marginBottom: 6, flexWrap: 'wrap' },
  toolBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 6, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  toolLabel: { fontSize: FontSize.xs, color: Colors.textMuted, fontWeight: '500' },
  durRow: { marginBottom: 6, maxHeight: 52 },
  durRowInner: { flexDirection: 'row', gap: 6, paddingVertical: 2 },
  durBtn: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 4, borderRadius: BorderRadius.md, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface, minWidth: 44 },
  durLabel: { fontSize: 8, color: Colors.textMuted, marginTop: 1 },
  dotIcon: { fontSize: 20, color: Colors.text, fontWeight: 'bold', lineHeight: 24 },
  staffScroll: { borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  selectionInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, padding: Spacing.sm, borderRadius: BorderRadius.md, borderWidth: 1, backgroundColor: Colors.surfaceAlt },
  selectionText: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text, flex: 1 },
  selectionActions: { flexDirection: 'row', gap: 8 },
  pitchBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  voiceTabs: { flexDirection: 'row', marginBottom: Spacing.sm, gap: 2 },
  voiceTab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: Spacing.sm, borderBottomWidth: 2, borderBottomColor: Colors.border },
  tabDot: { width: 8, height: 8, borderRadius: 4 },
  tabLabel: { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: '500' },
  tabCount: { fontSize: 10, color: Colors.textMuted, backgroundColor: Colors.surface, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 8, overflow: 'hidden' },
});

export default StaffEditor;
