import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, {
  Line,
  Rect,
  Ellipse,
  Path,
  G,
  Text as SvgText,
} from 'react-native-svg';
import { Hymn, VoicePart, Note, NoteType } from '../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';

/* ═══════════════════════════════════════════════════════════════
   LAYOUT CONSTANTS
   ═══════════════════════════════════════════════════════════════ */
const { width: SCREEN_WIDTH } = Dimensions.get('window');

const LINE_SP = 10;
const STAFF_H = LINE_SP * 4;
const TREBLE_TOP = 60;
const CLEF_AREA_W = 32;
const KEY_SIG_NOTE_W = 10;
const TIME_SIG_W = 22;
const STAFF_PAD_LEFT = 6;
const STAFF_PAD_RIGHT = 6;
const BAR_CLEARANCE = 8;
const PX_PER_BEAT = 32;
const NOTE_RX = 5;
const NOTE_RY = 3.8;
const STEM_LEN = 28;
const DOT_OFFSET = 9;
const LYRICS_FONT = 9;
const LYRICS_ROW_H = 13;
const LYRICS_GAP = 8;
const MIN_STEM_SPACE = 16;
const SYSTEM_PAD_BOTTOM = 10;

const STAFF_COLOR = Colors.staff;

const VOICE_COLORS: Record<VoicePart, string> = {
  soprano: Colors.soprano,
  alto: Colors.alto,
  tenor: Colors.tenor,
  bass: Colors.bass,
};

/* ═══════════════════════════════════════════════════════════════
   KEY SIGNATURE DATA
   ═══════════════════════════════════════════════════════════════ */

const SHARP_POS_TREBLE = [8, 5, 9, 6, 3, 7, 4];
const SHARP_POS_BASS   = [6, 3, 7, 4, 1, 5, 2];
const FLAT_POS_TREBLE  = [4, 7, 3, 6, 2, 5, 1];
const FLAT_POS_BASS    = [2, 5, 1, 4, 0, 3, -1];

const KEY_ACCIDENTALS: Record<string, { count: number; type: 'sharp' | 'flat' }> = {
  'C':  { count: 0, type: 'sharp' },
  'G':  { count: 1, type: 'sharp' },
  'D':  { count: 2, type: 'sharp' },
  'A':  { count: 3, type: 'sharp' },
  'E':  { count: 4, type: 'sharp' },
  'B':  { count: 5, type: 'sharp' },
  'F#': { count: 6, type: 'sharp' },
  'C#': { count: 7, type: 'sharp' },
  'F':  { count: 1, type: 'flat' },
  'Bb': { count: 2, type: 'flat' },
  'Eb': { count: 3, type: 'flat' },
  'Ab': { count: 4, type: 'flat' },
  'Db': { count: 5, type: 'flat' },
  'Gb': { count: 6, type: 'flat' },
  'Cb': { count: 7, type: 'flat' },
  'Am': { count: 0, type: 'sharp' },
  'Em': { count: 1, type: 'sharp' },
  'Bm': { count: 2, type: 'sharp' },
  'F#m': { count: 3, type: 'sharp' },
  'C#m': { count: 4, type: 'sharp' },
  'Dm': { count: 1, type: 'flat' },
  'Gm': { count: 2, type: 'flat' },
  'Cm': { count: 3, type: 'flat' },
  'Fm': { count: 4, type: 'flat' },
};

/* ═══════════════════════════════════════════════════════════════
   MIDI → STAFF Y POSITION
   ═══════════════════════════════════════════════════════════════ */

const PC_TO_DIATONIC: Record<number, number> = {
  0: 0, 1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 3,
  7: 4, 8: 4, 9: 5, 10: 5, 11: 6,
};

function midiToDiatonic(midi: number): number {
  const octave = Math.floor(midi / 12) - 1;
  return octave * 7 + PC_TO_DIATONIC[midi % 12];
}

const TREBLE_REF = 64;
const BASS_REF = 43;

function noteY(midi: number, staffTop: number, refMidi: number): number {
  const refD = midiToDiatonic(refMidi);
  const noteD = midiToDiatonic(midi);
  return staffTop + STAFF_H - (noteD - refD) * (LINE_SP / 2);
}

/* ═══════════════════════════════════════════════════════════════
   NOTE TYPE HELPERS
   ═══════════════════════════════════════════════════════════════ */

function getNoteType(n: Note): NoteType {
  if (n.noteType) return n.noteType;
  if (n.duration >= 4) return 'whole';
  if (n.duration >= 3) return 'dotted-half';
  if (n.duration >= 2) return 'half';
  if (n.duration >= 1.5) return 'dotted-quarter';
  if (n.duration >= 1) return 'quarter';
  if (n.duration >= 0.75) return 'dotted-eighth';
  if (n.duration >= 0.5) return 'eighth';
  return 'sixteenth';
}
function isOpen(nt: NoteType) { return nt === 'whole' || nt === 'half' || nt === 'dotted-whole' || nt === 'dotted-half'; }
function hasStem(nt: NoteType) { return nt !== 'whole' && nt !== 'dotted-whole'; }
function hasFlag(nt: NoteType) { return nt === 'eighth' || nt === 'dotted-eighth' || nt === 'sixteenth'; }
function hasDot(nt: NoteType) { return nt.startsWith('dotted-'); }
function flagCount(nt: NoteType) { return nt === 'sixteenth' ? 2 : (nt === 'eighth' || nt === 'dotted-eighth') ? 1 : 0; }

/* ═══════════════════════════════════════════════════════════════
   DYNAMIC STAFF SPACING
   ═══════════════════════════════════════════════════════════════ */

function computeStaffGap(hymn: Hymn, numVerses: number): {
  trebleStemBelow: number;
  bassStemAbove: number;
  lyricsH: number;
  totalGap: number;
} {
  const trebleBottom = TREBLE_TOP + STAFF_H;

  let lowestTrebleY = trebleBottom;
  const scanTreble = (notes: Note[], stemDown: boolean) => {
    for (const n of notes) {
      if (n.isRest || n.midi === 0) continue;
      const y = noteY(n.midi, TREBLE_TOP, TREBLE_REF);
      if (y > lowestTrebleY) lowestTrebleY = y;
      if (stemDown && hasStem(getNoteType(n))) {
        const stemEnd = y + STEM_LEN;
        if (stemEnd > lowestTrebleY) lowestTrebleY = stemEnd;
      }
    }
  };
  scanTreble(hymn.voiceParts.soprano.notes, false);
  scanTreble(hymn.voiceParts.alto.notes, true);

  const trebleStemBelow = Math.max(MIN_STEM_SPACE, lowestTrebleY - trebleBottom + 4);

  let highestBassOffset = 0;
  const scanBass = (notes: Note[], stemUp: boolean) => {
    for (const n of notes) {
      if (n.isRest || n.midi === 0) continue;
      const y = noteY(n.midi, 0, BASS_REF);
      if (y < 0) highestBassOffset = Math.max(highestBassOffset, -y);
      if (stemUp && hasStem(getNoteType(n))) {
        const stemEnd = y - STEM_LEN;
        if (stemEnd < 0) highestBassOffset = Math.max(highestBassOffset, -stemEnd);
      }
    }
  };
  scanBass(hymn.voiceParts.tenor.notes, true);
  scanBass(hymn.voiceParts.bass.notes, false);

  const bassStemAbove = Math.max(MIN_STEM_SPACE, highestBassOffset + 4);
  const lyricsH = Math.max(numVerses, 1) * LYRICS_ROW_H + LYRICS_GAP * 2;
  const totalGap = trebleStemBelow + lyricsH + bassStemAbove;

  return { trebleStemBelow, bassStemAbove, lyricsH, totalGap };
}

/* ═══════════════════════════════════════════════════════════════
   SVG COMPONENTS
   ═══════════════════════════════════════════════════════════════ */

function LedgerLines({ x, y, staffTop }: { x: number; y: number; staffTop: number }) {
  const bottom = staffTop + STAFF_H;
  const w = NOTE_RX * 2 + 8;
  const els: React.ReactElement[] = [];
  if (y < staffTop - 1) {
    for (let ly = staffTop - LINE_SP; ly >= y - 1; ly -= LINE_SP) {
      els.push(<Line key={`la${Math.round(ly)}`} x1={x - w / 2} y1={ly} x2={x + w / 2} y2={ly} stroke={STAFF_COLOR} strokeWidth={0.9} />);
    }
  }
  if (y > bottom + 1) {
    for (let ly = bottom + LINE_SP; ly <= y + 1; ly += LINE_SP) {
      els.push(<Line key={`lb${Math.round(ly)}`} x1={x - w / 2} y1={ly} x2={x + w / 2} y2={ly} stroke={STAFF_COLOR} strokeWidth={0.9} />);
    }
  }
  return <>{els}</>;
}

function NoteGlyph({ x, y, noteType: nt, color, stemUp }: {
  x: number; y: number; noteType: NoteType; color: string; stemUp: boolean;
}) {
  const filled = !isOpen(nt);
  return (
    <G>
      <Ellipse cx={x} cy={y} rx={NOTE_RX} ry={NOTE_RY}
        fill={filled ? color : 'none'} stroke={color}
        strokeWidth={filled ? 0.6 : 1.5} rotation={-15} origin={`${x},${y}`} />
      {hasStem(nt) && (() => {
        const sx = stemUp ? x + NOTE_RX - 0.5 : x - NOTE_RX + 0.5;
        const sy2 = stemUp ? y - STEM_LEN : y + STEM_LEN;
        return (
          <G>
            <Line x1={sx} y1={y} x2={sx} y2={sy2} stroke={color} strokeWidth={1.2} />
            {hasFlag(nt) && Array.from({ length: flagCount(nt) }).map((_, i) => {
              // Leaf-shaped musical flag: a gentle teardrop curving away from the stem
              const fy = stemUp ? sy2 + i * 8 : sy2 - i * 8;
              const dir = stemUp ? 1 : -1;
              // Outer edge: wide sweeping curve outward
              // Inner edge: tighter curve back, creating a tapered leaf shape
              const d = [
                `M${sx},${fy}`,
                `C${sx + 3},${fy + 4 * dir} ${sx + 9},${fy + 7 * dir} ${sx + 8},${fy + 14 * dir}`,
                `C${sx + 7},${fy + 12 * dir} ${sx + 3},${fy + 10 * dir} ${sx},${fy + 8 * dir}`,
                'Z',
              ].join(' ');
              return <Path key={i} d={d} fill={color} />;
            })}
          </G>
        );
      })()}
      {hasDot(nt) && <Ellipse cx={x + DOT_OFFSET} cy={y - 1} rx={1.8} ry={1.8} fill={color} />}
    </G>
  );
}

function RestGlyph({ x, staffTop, noteType: nt }: { x: number; staffTop: number; noteType: NoteType }) {
  const c = STAFF_COLOR;
  if (nt === 'whole' || nt === 'dotted-whole')
    return <Rect x={x - 6} y={staffTop + LINE_SP} width={12} height={LINE_SP / 2} fill={c} />;
  if (nt === 'half' || nt === 'dotted-half')
    return <Rect x={x - 6} y={staffTop + LINE_SP * 2 - LINE_SP / 2} width={12} height={LINE_SP / 2} fill={c} />;
  const qy = staffTop + LINE_SP * 0.5;
  return <Path d={`M${x - 2},${qy} L${x + 3},${qy + 6} L${x - 2},${qy + 12} L${x + 3},${qy + 18} L${x - 2},${qy + 24}`}
    stroke={c} strokeWidth={2} fill="none" strokeLinecap="round" />;
}

/* ── Tie / slur curve ── */
function CurveLine({ x1, y1, x2, y2, above, color }: {
  x1: number; y1: number; x2: number; y2: number; above: boolean; color: string;
}) {
  const dx = x2 - x1;
  const my = (y1 + y2) / 2;
  const bulge = Math.max(8, Math.min(18, Math.abs(dx) * 0.25));
  const cpY = above ? my - bulge : my + bulge;
  const cp1x = x1 + dx * 0.25;
  const cp2x = x1 + dx * 0.75;
  return (
    <Path
      d={`M${x1},${y1} C${cp1x},${cpY} ${cp2x},${cpY} ${x2},${y2}`}
      stroke={color}
      strokeWidth={1.6}
      fill="none"
      strokeLinecap="round"
    />
  );
}

/* ── Treble clef (Unicode printed, 50% larger, bottom anchored at staff bottom) ── */
function TrebleClef({ x, staffTop }: { x: number; staffTop: number }) {
  // Unicode 𝄞 at fontSize = LINE_SP * 8.7, anchored so bottom aligns with staff bottom
  const fontSize = LINE_SP * 8.7;
  const staffBottom = staffTop + STAFF_H;
  return (
    <SvgText
      x={x}
      y={staffBottom}
      fontSize={fontSize}
      fill={STAFF_COLOR}
      textAnchor="middle"
      fontFamily="serif"
    >
      {'\u{1D11E}'}
    </SvgText>
  );
}

/* ── Bass clef (Unicode printed, 50% larger, top anchored at staff top) ── */
function BassClef({ x, staffTop }: { x: number; staffTop: number }) {
  // Unicode 𝄢 at fontSize = LINE_SP * 5.1, anchored so top aligns with staff top
  const fontSize = LINE_SP * 5.1;
  // alignmentBaseline="hanging" places the top of the glyph at y
  return (
    <SvgText
      x={x}
      y={staffTop}
      fontSize={fontSize}
      fill={STAFF_COLOR}
      textAnchor="middle"
      fontFamily="serif"
      alignmentBaseline="hanging"
    >
      {'\u{1D122}'}
    </SvgText>
  );
}

/* ── Key signature accidentals ── */
function KeySigAccidentals({ x, staffTop, keySig, clef }: {
  x: number; staffTop: number; keySig: string; clef: 'treble' | 'bass';
}) {
  const info = KEY_ACCIDENTALS[keySig];
  if (!info || info.count === 0) return null;

  const positions = info.type === 'sharp'
    ? (clef === 'treble' ? SHARP_POS_TREBLE : SHARP_POS_BASS)
    : (clef === 'treble' ? FLAT_POS_TREBLE : FLAT_POS_BASS);

  return (
    <G>
      {positions.slice(0, info.count).map((pos, i) => {
        const cy = staffTop + STAFF_H - pos * (LINE_SP / 2);
        const px = x + i * KEY_SIG_NOTE_W;

        if (info.type === 'sharp') {
          const h = LINE_SP * 1.1;
          const w = LINE_SP * 0.55;
          return (
            <G key={`sh${i}`}>
              <Line x1={px - w * 0.22} y1={cy - h * 0.55} x2={px - w * 0.22} y2={cy + h * 0.55}
                stroke={STAFF_COLOR} strokeWidth={0.9} />
              <Line x1={px + w * 0.22} y1={cy - h * 0.55} x2={px + w * 0.22} y2={cy + h * 0.55}
                stroke={STAFF_COLOR} strokeWidth={0.9} />
              <Line x1={px - w * 0.5} y1={cy - LINE_SP * 0.18 + 0.5}
                    x2={px + w * 0.5} y2={cy - LINE_SP * 0.18 - 0.5}
                stroke={STAFF_COLOR} strokeWidth={2.0} />
              <Line x1={px - w * 0.5} y1={cy + LINE_SP * 0.18 + 0.5}
                    x2={px + w * 0.5} y2={cy + LINE_SP * 0.18 - 0.5}
                stroke={STAFF_COLOR} strokeWidth={2.0} />
            </G>
          );
        } else {
          const top = cy - LINE_SP * 0.9;
          const bx = px;
          return (
            <G key={`fl${i}`}>
              <Line x1={bx - 1} y1={top} x2={bx - 1} y2={cy + LINE_SP * 0.35}
                stroke={STAFF_COLOR} strokeWidth={1.0} />
              <Path
                d={`M${bx - 1},${cy + LINE_SP * 0.35} C${bx + LINE_SP * 0.45},${cy + LINE_SP * 0.1} ${bx + LINE_SP * 0.5},${cy - LINE_SP * 0.35} ${bx - 1},${cy - LINE_SP * 0.15}`}
                stroke={STAFF_COLOR}
                strokeWidth={1.1}
                fill="none"
              />
            </G>
          );
        }
      })}
    </G>
  );
}

/* ── Time signature ── */
function TimeSig({ x, staffTop, sig }: { x: number; staffTop: number; sig: string }) {
  const [top, bottom] = sig.split('/');
  const halfStaff = LINE_SP * 2;
  const sz = halfStaff * 1.1;
  const topY = staffTop + halfStaff + 0.5;
  const bottomY = staffTop + STAFF_H + 0.5;
  return (
    <G>
      <SvgText x={x} y={topY} fontSize={sz} fontWeight="bold" fontFamily="serif"
        fill={STAFF_COLOR} textAnchor="middle">{top || '4'}</SvgText>
      <SvgText x={x} y={bottomY} fontSize={sz} fontWeight="bold" fontFamily="serif"
        fill={STAFF_COLOR} textAnchor="middle">{bottom || '4'}</SvgText>
    </G>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MEASURE-AWARE LAYOUT ENGINE
   ═══════════════════════════════════════════════════════════════ */

interface Measure {
  startIdx: number;
  count: number;
  beats: number;
  naturalWidth: number;
}

function buildMeasures(notes: Note[]): Measure[] {
  const measures: Measure[] = [];
  let curStart = 0;
  for (let i = 0; i < notes.length; i++) {
    if (notes[i].barBefore && i > 0) {
      const slice = notes.slice(curStart, i);
      const beats = slice.reduce((s, n) => s + n.duration, 0);
      measures.push({ startIdx: curStart, count: i - curStart, beats, naturalWidth: beats * PX_PER_BEAT });
      curStart = i;
    }
  }
  const slice = notes.slice(curStart);
  const beats = slice.reduce((s, n) => s + n.duration, 0);
  if (slice.length > 0) {
    measures.push({ startIdx: curStart, count: notes.length - curStart, beats, naturalWidth: beats * PX_PER_BEAT });
  }
  return measures;
}

interface SystemLayout {
  measures: Measure[];
  contentWidth: number;
  stretchFactor: number;
}

function buildSystemsFromMeasures(measures: Measure[], usableWidth: number): SystemLayout[] {
  const systems: SystemLayout[] = [];
  let cur: Measure[] = [];
  let curW = 0;

  for (const m of measures) {
    const mw = m.naturalWidth + BAR_CLEARANCE;
    if (cur.length > 0 && curW + mw > usableWidth) {
      const stretch = usableWidth / curW;
      systems.push({ measures: cur, contentWidth: curW, stretchFactor: stretch });
      cur = [];
      curW = 0;
    }
    cur.push(m);
    curW += mw;
  }
  if (cur.length > 0) {
    const stretch = curW < usableWidth * 0.5 ? 1 : usableWidth / curW;
    systems.push({ measures: cur, contentWidth: curW, stretchFactor: stretch });
  }
  return systems;
}

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

interface Props {
  hymn: Hymn;
  activeParts: Record<VoicePart, boolean>;
  currentBeat: number;
}

export default function SheetMusicView({ hymn, activeParts, currentBeat }: Props) {
  const maxWidth = SCREEN_WIDTH - Spacing.md * 2;
  const numVerses = hymn.verses.length;
  const keySig = hymn.keySignature;
  const keyInfo = KEY_ACCIDENTALS[keySig] || { count: 0, type: 'sharp' as const };
  const keySigWidth = keyInfo.count * KEY_SIG_NOTE_W;

  const preambleW = STAFF_PAD_LEFT + CLEF_AREA_W + keySigWidth + (keySigWidth > 0 ? 4 : 0) + TIME_SIG_W + 8;
  const subsequentPreambleW = STAFF_PAD_LEFT + CLEF_AREA_W + keySigWidth + (keySigWidth > 0 ? 4 : 0) + 4;
  const usableWidth = maxWidth - preambleW - STAFF_PAD_RIGHT;
  const usableWidthSubsequent = maxWidth - subsequentPreambleW - STAFF_PAD_RIGHT;

  const { trebleStemBelow, bassStemAbove, lyricsH, totalGap } = useMemo(
    () => computeStaffGap(hymn, numVerses),
    [hymn, numVerses]
  );
  const bassTop = TREBLE_TOP + STAFF_H + totalGap;
  const systemH = bassTop + STAFF_H + MIN_STEM_SPACE + SYSTEM_PAD_BOTTOM;

  const lyricsBaseY = TREBLE_TOP + STAFF_H + trebleStemBelow + LYRICS_GAP;

  const sopranoNotes = hymn.voiceParts.soprano.notes;

  // Build systems with variable usable width
  const systems = useMemo(() => {
    const measures = buildMeasures(sopranoNotes);
    const result: SystemLayout[] = [];
    let remaining = [...measures];
    let isFirst = true;

    while (remaining.length > 0) {
      const width = isFirst ? usableWidth : usableWidthSubsequent;
      const batch = buildSystemsFromMeasures(remaining, width);
      if (batch.length === 0) break;
      result.push(batch[0]);
      const usedCount = batch[0].measures.length;
      remaining = remaining.slice(usedCount);
      isFirst = false;
    }
    return result;
  }, [sopranoNotes, usableWidth, usableWidthSubsequent]);

  const tY = (midi: number) => noteY(midi, TREBLE_TOP, TREBLE_REF);
  const bY = (midi: number) => noteY(midi, bassTop, BASS_REF);

  const beatPositions = useMemo(() => {
    const arr: number[] = [];
    let b = 0;
    for (const n of sopranoNotes) { arr.push(b); b += n.duration; }
    return arr;
  }, [sopranoNotes]);

  // Pre-compute note X positions for tie/slur lookups
  const noteXMap = useMemo(() => {
    const map = new Map<number, { x: number; systemIdx: number }>();
    systems.forEach((sys, si) => {
      const sf = sys.stretchFactor;
      const startX = si === 0 ? preambleW : subsequentPreambleW;
      let mx = startX;
      sys.measures.forEach((measure) => {
        const mw = (measure.naturalWidth + BAR_CLEARANCE) * sf;
        const noteAreaStart = mx + BAR_CLEARANCE / 2;
        const noteAreaWidth = mw - BAR_CLEARANCE;
        const beatScale = noteAreaWidth / Math.max(measure.beats, 0.5);
        let beatOffset = 0;
        for (let ni = 0; ni < measure.count; ni++) {
          const globalIdx = measure.startIdx + ni;
          const note = sopranoNotes[globalIdx];
          if (!note) continue;
          const nx = noteAreaStart + beatOffset * beatScale + (note.duration * beatScale) / 2;
          map.set(globalIdx, { x: nx, systemIdx: si });
          beatOffset += note.duration;
        }
        mx += mw;
      });
    });
    return map;
  }, [systems, sopranoNotes, preambleW, subsequentPreambleW]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>#{hymn.number} — {hymn.title}</Text>
        <View style={styles.metaRow}>
          {hymn.tuneName && <Text style={styles.meta}>Tune: {hymn.tuneName}</Text>}
          <Text style={styles.meta}>
            Key: {hymn.keySignature} • Time: {hymn.timeSignature} • ♩= {hymn.tempo}
          </Text>
        </View>
        {hymn.composer && <Text style={styles.composer}>{hymn.composer}</Text>}
      </View>

      {systems.map((sys, si) => {
        const isFirstSystem = si === 0;
        const sysPreambleW = isFirstSystem ? preambleW : subsequentPreambleW;
        const sf = sys.stretchFactor;
        const clefX = STAFF_PAD_LEFT + CLEF_AREA_W / 2;
        const keySigStartX = STAFF_PAD_LEFT + CLEF_AREA_W + 4;
        const timeSigX = keySigStartX + keySigWidth + (keySigWidth > 0 ? 4 : 0) + TIME_SIG_W / 2;
        const notesStartX = sysPreambleW;

        return (
          <View key={si} style={styles.systemContainer}>
            <Svg width={maxWidth} height={systemH} viewBox={`0 0 ${maxWidth} ${systemH}`}>

              {[0, 1, 2, 3, 4].map(i => (
                <G key={`sl${i}`}>
                  <Line x1={STAFF_PAD_LEFT} y1={TREBLE_TOP + i * LINE_SP}
                    x2={maxWidth - STAFF_PAD_RIGHT} y2={TREBLE_TOP + i * LINE_SP}
                    stroke={STAFF_COLOR} strokeWidth={0.7} />
                  <Line x1={STAFF_PAD_LEFT} y1={bassTop + i * LINE_SP}
                    x2={maxWidth - STAFF_PAD_RIGHT} y2={bassTop + i * LINE_SP}
                    stroke={STAFF_COLOR} strokeWidth={0.7} />
                </G>
              ))}

              <Line x1={STAFF_PAD_LEFT} y1={TREBLE_TOP} x2={STAFF_PAD_LEFT} y2={bassTop + STAFF_H}
                stroke={STAFF_COLOR} strokeWidth={2.5} />

              <TrebleClef x={clefX} staffTop={TREBLE_TOP} />
              <BassClef x={clefX} staffTop={bassTop} />

              {keyInfo.count > 0 && (
                <G>
                  <KeySigAccidentals x={keySigStartX + KEY_SIG_NOTE_W / 2} staffTop={TREBLE_TOP} keySig={keySig} clef="treble" />
                  <KeySigAccidentals x={keySigStartX + KEY_SIG_NOTE_W / 2} staffTop={bassTop} keySig={keySig} clef="bass" />
                </G>
              )}

              {isFirstSystem && (
                <G>
                  <TimeSig x={timeSigX} staffTop={TREBLE_TOP} sig={hymn.timeSignature} />
                  <TimeSig x={timeSigX} staffTop={bassTop} sig={hymn.timeSignature} />
                </G>
              )}

              {(() => {
                let mx = notesStartX;
                const allEls: React.ReactElement[] = [];

                sys.measures.forEach((measure, mi) => {
                  const mw = (measure.naturalWidth + BAR_CLEARANCE) * sf;
                  const noteAreaStart = mx + BAR_CLEARANCE / 2;
                  const noteAreaWidth = mw - BAR_CLEARANCE;
                  const beatScale = noteAreaWidth / Math.max(measure.beats, 0.5);

                  let beatOffset = 0;
                  for (let ni = 0; ni < measure.count; ni++) {
                    const globalIdx = measure.startIdx + ni;
                    const soprNote = sopranoNotes[globalIdx];
                    if (!soprNote) continue;

                    const nx = noteAreaStart + beatOffset * beatScale + (soprNote.duration * beatScale) / 2;
                    beatOffset += soprNote.duration;

                    const bp = beatPositions[globalIdx];
                    if (bp !== undefined) {
                      const bps = hymn.tempo / 60;
                      const beatMs = (bp / bps) * 1000;
                      const nextMs = ((bp + soprNote.duration) / bps) * 1000;
                      if (currentBeat >= beatMs && currentBeat < nextMs) {
                        allEls.push(
                          <Rect key={`hl-${globalIdx}`}
                            x={nx - NOTE_RX - 4} y={TREBLE_TOP - 4}
                            width={NOTE_RX * 2 + 8} height={bassTop + STAFF_H - TREBLE_TOP + 8}
                            fill={Colors.highlight} rx={3} />
                        );
                      }
                    }

                    const renderTie = (
                      partKey: string,
                      note: Note,
                      nextNoteGetter: () => Note | undefined,
                      yFn: (m: number) => number,
                      color: string,
                      above: boolean,
                    ) => {
                      // Render tie (connects to immediate next note)
                      if (note.tieToNext) {
                        const nextNote = nextNoteGetter();
                        if (nextNote && nextNote.midi !== 0) {
                          const nextPos = noteXMap.get(globalIdx + 1);
                          if (nextPos && nextPos.systemIdx === si) {
                            const y1 = yFn(note.midi);
                            const y2 = yFn(nextNote.midi);
                            const offset = above ? -NOTE_RY - 3 : NOTE_RY + 3;
                            allEls.push(
                              <CurveLine
                                key={`tie-${partKey}-${globalIdx}`}
                                x1={nx + NOTE_RX}
                                y1={y1 + offset}
                                x2={nextPos.x - NOTE_RX}
                                y2={y2 + offset}
                                above={above}
                                color={color}
                              />
                            );
                          }
                        }
                      }
                    };

                    // Render slur (connects from slurStart to slurEnd, may span multiple notes)
                    const renderSlur = (
                      partKey: string,
                      partNotes: Note[],
                      yFn: (m: number) => number,
                      color: string,
                      above: boolean,
                    ) => {
                      const note = partNotes[globalIdx];
                      if (!note || !note.slurStart) return;
                      // Find the note with slurEnd
                      let endIdx = globalIdx + 1;
                      while (endIdx < partNotes.length) {
                        if (partNotes[endIdx].slurEnd) break;
                        endIdx++;
                      }
                      if (endIdx >= partNotes.length) return;
                      const endPos = noteXMap.get(endIdx);
                      if (!endPos || endPos.systemIdx !== si) return;
                      const startNote = partNotes[globalIdx];
                      const endNote = partNotes[endIdx];
                      if (!startNote || startNote.midi === 0 || !endNote || endNote.midi === 0) return;
                      const y1 = yFn(startNote.midi);
                      const y2 = yFn(endNote.midi);
                      const offset = above ? -NOTE_RY - 5 : NOTE_RY + 5;
                      allEls.push(
                        <CurveLine
                          key={`slur-${partKey}-${globalIdx}`}
                          x1={nx + NOTE_RX}
                          y1={y1 + offset}
                          x2={endPos.x - NOTE_RX}
                          y2={y2 + offset}
                          above={above}
                          color={color}
                        />
                      );
                    };

                    if (activeParts.soprano) {
                      const sn = hymn.voiceParts.soprano.notes[globalIdx];
                      if (sn) {
                        const nt = getNoteType(sn);
                        if (sn.isRest || sn.midi === 0) {
                          allEls.push(<RestGlyph key={`sr${globalIdx}`} x={nx} staffTop={TREBLE_TOP} noteType={nt} />);
                        } else {
                          const sy = tY(sn.midi);
                          allEls.push(<LedgerLines key={`sll${globalIdx}`} x={nx} y={sy} staffTop={TREBLE_TOP} />);
                          allEls.push(<NoteGlyph key={`sn${globalIdx}`} x={nx} y={sy} noteType={nt} color={VOICE_COLORS.soprano} stemUp={true} />);
                          renderTie('s', sn, () => hymn.voiceParts.soprano.notes[globalIdx + 1], tY, VOICE_COLORS.soprano, true);
                          renderSlur('s', hymn.voiceParts.soprano.notes, tY, VOICE_COLORS.soprano, true);
                        }
                      }
                    }

                    if (activeParts.alto) {
                      const an = hymn.voiceParts.alto.notes[globalIdx];
                      if (an) {
                        const nt = getNoteType(an);
                        if (an.isRest || an.midi === 0) {
                          allEls.push(<RestGlyph key={`ar${globalIdx}`} x={nx + 2} staffTop={TREBLE_TOP} noteType={nt} />);
                        } else {
                          const ay = tY(an.midi);
                          allEls.push(<LedgerLines key={`all${globalIdx}`} x={nx} y={ay} staffTop={TREBLE_TOP} />);
                          allEls.push(<NoteGlyph key={`an${globalIdx}`} x={nx} y={ay} noteType={nt} color={VOICE_COLORS.alto} stemUp={false} />);
                          renderTie('a', an, () => hymn.voiceParts.alto.notes[globalIdx + 1], tY, VOICE_COLORS.alto, false);
                          renderSlur('a', hymn.voiceParts.alto.notes, tY, VOICE_COLORS.alto, false);
                        }
                      }
                    }

                    if (activeParts.tenor) {
                      const tn = hymn.voiceParts.tenor.notes[globalIdx];
                      if (tn) {
                        const nt = getNoteType(tn);
                        if (tn.isRest || tn.midi === 0) {
                          allEls.push(<RestGlyph key={`tr${globalIdx}`} x={nx} staffTop={bassTop} noteType={nt} />);
                        } else {
                          const ty2 = bY(tn.midi);
                          allEls.push(<LedgerLines key={`tll${globalIdx}`} x={nx} y={ty2} staffTop={bassTop} />);
                          allEls.push(<NoteGlyph key={`tn${globalIdx}`} x={nx} y={ty2} noteType={nt} color={VOICE_COLORS.tenor} stemUp={true} />);
                          renderTie('t', tn, () => hymn.voiceParts.tenor.notes[globalIdx + 1], bY, VOICE_COLORS.tenor, true);
                          renderSlur('t', hymn.voiceParts.tenor.notes, bY, VOICE_COLORS.tenor, true);
                        }
                      }
                    }

                    if (activeParts.bass) {
                      const bn = hymn.voiceParts.bass.notes[globalIdx];
                      if (bn) {
                        const nt = getNoteType(bn);
                        if (bn.isRest || bn.midi === 0) {
                          allEls.push(<RestGlyph key={`br${globalIdx}`} x={nx + 2} staffTop={bassTop} noteType={nt} />);
                        } else {
                          const by = bY(bn.midi);
                          allEls.push(<LedgerLines key={`bll${globalIdx}`} x={nx} y={by} staffTop={bassTop} />);
                          allEls.push(<NoteGlyph key={`bn${globalIdx}`} x={nx} y={by} noteType={nt} color={VOICE_COLORS.bass} stemUp={false} />);
                          renderTie('b', bn, () => hymn.voiceParts.bass.notes[globalIdx + 1], bY, VOICE_COLORS.bass, false);
                          renderSlur('b', hymn.voiceParts.bass.notes, bY, VOICE_COLORS.bass, false);
                        }
                      }
                    }

                    {
                      const sn = hymn.voiceParts.soprano.notes[globalIdx];
                      if (sn && !sn.isRest && sn.midi !== 0) {
                        if (sn.syllable) {
                          allEls.push(
                            <SvgText key={`ly1-${globalIdx}`}
                              x={nx} y={lyricsBaseY + LYRICS_ROW_H * 0.85}
                              fontSize={LYRICS_FONT} fill={Colors.text}
                              textAnchor="middle" fontFamily="serif">
                              {sn.syllable}
                            </SvgText>
                          );
                        }
                        if (sn.verseSyllables) {
                          Object.entries(sn.verseSyllables).forEach(([vn, syl]) => {
                            const row = parseInt(vn, 10);
                            allEls.push(
                              <SvgText key={`ly${vn}-${globalIdx}`}
                                x={nx} y={lyricsBaseY + (row - 1) * LYRICS_ROW_H + LYRICS_ROW_H * 0.85}
                                fontSize={LYRICS_FONT} fill={Colors.textSecondary}
                                textAnchor="middle" fontFamily="serif">
                                {syl}
                              </SvgText>
                            );
                          });
                        }
                      }
                    }
                  }

                  // Barline at END of measure (separate treble/bass)
                  const barX = mx + mw;
                  const isLastMeasureOfLastSystem = (si === systems.length - 1) && (mi === sys.measures.length - 1);
                  if (!isLastMeasureOfLastSystem) {
                    allEls.push(
                      <Line key={`tbar-${si}-${mi}`}
                        x1={barX} y1={TREBLE_TOP}
                        x2={barX} y2={TREBLE_TOP + STAFF_H}
                        stroke={STAFF_COLOR} strokeWidth={0.8} />
                    );
                    allEls.push(
                      <Line key={`bbar-${si}-${mi}`}
                        x1={barX} y1={bassTop}
                        x2={barX} y2={bassTop + STAFF_H}
                        stroke={STAFF_COLOR} strokeWidth={0.8} />
                    );
                  }

                  mx += mw;
                });

                if (si === systems.length - 1) {
                  const endX = mx;
                  allEls.push(
                    <G key="final-bar-treble">
                      <Line x1={endX - 5} y1={TREBLE_TOP} x2={endX - 5} y2={TREBLE_TOP + STAFF_H}
                        stroke={STAFF_COLOR} strokeWidth={1} />
                      <Line x1={endX - 1} y1={TREBLE_TOP} x2={endX - 1} y2={TREBLE_TOP + STAFF_H}
                        stroke={STAFF_COLOR} strokeWidth={2.5} />
                    </G>
                  );
                  allEls.push(
                    <G key="final-bar-bass">
                      <Line x1={endX - 5} y1={bassTop} x2={endX - 5} y2={bassTop + STAFF_H}
                        stroke={STAFF_COLOR} strokeWidth={1} />
                      <Line x1={endX - 1} y1={bassTop} x2={endX - 1} y2={bassTop + STAFF_H}
                        stroke={STAFF_COLOR} strokeWidth={2.5} />
                    </G>
                  );
                }

                return allEls;
              })()}
            </Svg>
          </View>
        );
      })}

      <View style={styles.legend}>
        {(['soprano', 'alto', 'tenor', 'bass'] as VoicePart[]).map(part => (
          <View key={part}
            style={[styles.legendItem, !activeParts[part] && styles.legendItemInactive]}>
            <View style={[styles.legendDot, { backgroundColor: VOICE_COLORS[part] }]} />
            <Text style={[styles.legendText, !activeParts[part] && styles.legendTextInactive]}>
              {part.charAt(0).toUpperCase() + part.slice(1)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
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
  systemContainer: {
    marginBottom: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.xs,
    overflow: 'hidden',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
    marginTop: Spacing.sm,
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
});
