import React, { useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions, Platform } from 'react-native';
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

/* ── Treble clef (Unicode 𝄞, platform-scaled) ── */
function TrebleClef({ x, staffTop }: { x: number; staffTop: number }) {
  // Unicode 𝄞 rendered via SvgText. Font metrics vary per platform,
  // so we use Platform-specific fontSize to keep it consistent.
  const fontSize = Platform.select({
    android: LINE_SP * 5.8,  // Android renders musical Unicode larger
    default: LINE_SP * 8.7,  // Web / iOS
  });
  const staffBottom = staffTop + STAFF_H;
  // On Android the glyph sits higher, nudge Y down
  const yAdjust = Platform.select({ android: LINE_SP * 1.2, default: 0 });
  return (
    <SvgText
      x={x}
      y={staffBottom + yAdjust}
      fontSize={fontSize}
      fill={STAFF_COLOR}
      textAnchor="middle"
      fontFamily="serif"
    >
      {'\u{1D11E}'}
    </SvgText>
  );
}

/* ── Bass clef (Unicode 𝄢, platform-scaled) ── */
function BassClef({ x, staffTop }: { x: number; staffTop: number }) {
  const fontSize = Platform.select({
    android: LINE_SP * 3.4,
    default: LINE_SP * 5.1,
  });
  const yAdjust = Platform.select({ android: LINE_SP * 0.5, default: 0 });
  return (
    <SvgText
      x={x}
      y={staffTop + yAdjust}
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

/** Build measures from a single voice part's note array */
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

/**
 * Build a unified measure list that uses the *maximum* beat count per measure
 * across all four voice parts. This ensures all parts share the same measure
 * widths even when they have different numbers of notes.
 */
function buildUnifiedMeasures(hymn: Hymn): { measures: Measure[]; partMeasures: Record<VoicePart, Measure[]> } {
  const parts: VoicePart[] = ['soprano', 'alto', 'tenor', 'bass'];
  const partMeasures: Record<VoicePart, Measure[]> = {
    soprano: buildMeasures(hymn.voiceParts.soprano.notes),
    alto: buildMeasures(hymn.voiceParts.alto.notes),
    tenor: buildMeasures(hymn.voiceParts.tenor.notes),
    bass: buildMeasures(hymn.voiceParts.bass.notes),
  };
  // Use soprano as the primary measure structure (it determines the number of measures)
  const sopranoM = partMeasures.soprano;
  const unified: Measure[] = sopranoM.map((sm, mi) => {
    let maxBeats = sm.beats;
    for (const p of parts) {
      const pm = partMeasures[p][mi];
      if (pm) maxBeats = Math.max(maxBeats, pm.beats);
    }
    return { startIdx: sm.startIdx, count: sm.count, beats: maxBeats, naturalWidth: maxBeats * PX_PER_BEAT };
  });
  return { measures: unified, partMeasures };
}

interface SystemLayout {
  measures: Measure[];
  contentWidth: number;
  stretchFactor: number;
  /** index into the unified measures array */
  measureStartIdx: number;
}

function buildSystemsFromMeasures(measures: Measure[], usableWidth: number): SystemLayout[] {
  const systems: SystemLayout[] = [];
  let cur: Measure[] = [];
  let curW = 0;
  let startIdx = 0;
  let curStartIdx = 0;

  for (let i = 0; i < measures.length; i++) {
    const m = measures[i];
    const mw = m.naturalWidth + BAR_CLEARANCE;
    if (cur.length > 0 && curW + mw > usableWidth) {
      const stretch = usableWidth / curW;
      systems.push({ measures: cur, contentWidth: curW, stretchFactor: stretch, measureStartIdx: curStartIdx });
      cur = [];
      curW = 0;
      curStartIdx = i;
    }
    cur.push(m);
    curW += mw;
  }
  if (cur.length > 0) {
    const stretch = curW < usableWidth * 0.5 ? 1 : usableWidth / curW;
    systems.push({ measures: cur, contentWidth: curW, stretchFactor: stretch, measureStartIdx: curStartIdx });
  }
  return systems;
}

/** Compute the X position for each note within a measure based on its beat offset.
 *  Notes are placed at their beat onset, with a small inset so the first note
 *  isn't jammed against the barline. This ensures a soprano dotted-half note
 *  in a 3-beat measure aligns with the first alto note, not the center. */
function computePartNotePositions(
  partNotes: Note[],
  partMeasure: Measure,
  noteAreaStart: number,
  noteAreaWidth: number,
  measureBeats: number,
): { x: number; noteIdx: number }[] {
  const beatScale = noteAreaWidth / Math.max(measureBeats, 0.5);
  const ONSET_INSET = NOTE_RX + 2; // small inset so heads don't touch the barline
  const result: { x: number; noteIdx: number }[] = [];
  let beatOffset = 0;
  for (let ni = 0; ni < partMeasure.count; ni++) {
    const noteIdx = partMeasure.startIdx + ni;
    const note = partNotes[noteIdx];
    if (!note) continue;
    const nx = noteAreaStart + ONSET_INSET + beatOffset * beatScale;
    result.push({ x: nx, noteIdx });
    beatOffset += note.duration;
  }
  return result;
}

/* ═══════════════════════════════════════════════════════════════
   BEAM RENDERING
   ═══════════════════════════════════════════════════════════════ */

/** Group consecutive flagged notes that share the same beamGroup id */
function collectBeamGroups(
  positions: { x: number; noteIdx: number }[],
  partNotes: Note[],
): { noteIndices: number[]; xs: number[] }[] {
  const groups: { noteIndices: number[]; xs: number[] }[] = [];
  let curGroup: { noteIndices: number[]; xs: number[] } | null = null;
  let prevBeamId: number | undefined;

  for (const { x, noteIdx } of positions) {
    const note = partNotes[noteIdx];
    if (!note || note.isRest || note.midi === 0) {
      if (curGroup && curGroup.noteIndices.length >= 2) groups.push(curGroup);
      curGroup = null;
      prevBeamId = undefined;
      continue;
    }
    const nt = getNoteType(note);
    const fc = flagCount(nt);
    if (fc > 0 && note.beamGroup !== undefined) {
      if (curGroup && note.beamGroup === prevBeamId) {
        curGroup.noteIndices.push(noteIdx);
        curGroup.xs.push(x);
      } else {
        if (curGroup && curGroup.noteIndices.length >= 2) groups.push(curGroup);
        curGroup = { noteIndices: [noteIdx], xs: [x] };
      }
      prevBeamId = note.beamGroup;
    } else {
      // Even without beamGroup, group consecutive eighth/sixteenth notes
      if (fc > 0) {
        if (curGroup) {
          curGroup.noteIndices.push(noteIdx);
          curGroup.xs.push(x);
        } else {
          curGroup = { noteIndices: [noteIdx], xs: [x] };
        }
        prevBeamId = note.beamGroup;
      } else {
        if (curGroup && curGroup.noteIndices.length >= 2) groups.push(curGroup);
        curGroup = null;
        prevBeamId = undefined;
      }
    }
  }
  if (curGroup && curGroup.noteIndices.length >= 2) groups.push(curGroup);
  return groups;
}

function BeamGroup({ xs, ys, stemUp, color, notes }: {
  xs: number[]; ys: number[]; stemUp: boolean; color: string; notes: Note[];
}) {
  const BEAM_THICK = 3;
  const BEAM_GAP = 4;
  const els: React.ReactElement[] = [];

  // Compute stem endpoints
  const stemXs = xs.map((x) => stemUp ? x + NOTE_RX - 0.5 : x - NOTE_RX + 0.5);
  const stemEnds = ys.map((y) => stemUp ? y - STEM_LEN : y + STEM_LEN);

  // Draw stems
  for (let i = 0; i < xs.length; i++) {
    els.push(
      <Line key={`bstem-${i}`}
        x1={stemXs[i]} y1={ys[i]}
        x2={stemXs[i]} y2={stemEnds[i]}
        stroke={color} strokeWidth={1.2} />
    );
  }

  // Primary beam across all notes
  const y1 = stemEnds[0];
  const y2 = stemEnds[stemEnds.length - 1];
  els.push(
    <Line key="beam-primary"
      x1={stemXs[0]} y1={y1}
      x2={stemXs[stemXs.length - 1]} y2={y2}
      stroke={color} strokeWidth={BEAM_THICK}
      strokeLinecap="butt" />
  );

  // Secondary beams for sixteenth notes
  for (let i = 0; i < notes.length; i++) {
    const fc = flagCount(getNoteType(notes[i]));
    if (fc >= 2) {
      const dir = stemUp ? 1 : -1;
      const beamY1Off = BEAM_GAP * dir;
      // Interpolate Y along primary beam
      const t = xs.length > 1 ? i / (xs.length - 1) : 0;
      const baseY = y1 + (y2 - y1) * t;
      const secY = baseY + beamY1Off;

      // Draw secondary beam as a stub
      const prevX = i > 0 ? stemXs[i - 1] : stemXs[i] - 6;
      const nextX = i < xs.length - 1 ? stemXs[i + 1] : stemXs[i] + 6;
      // Check if neighbours also have 2 flags
      const prevFc = i > 0 ? flagCount(getNoteType(notes[i - 1])) : 0;
      const nextFc = i < notes.length - 1 ? flagCount(getNoteType(notes[i + 1])) : 0;

      if (prevFc >= 2 && nextFc >= 2) {
        // Already covered by full secondary beam drawn at group level below
      } else if (prevFc >= 2) {
        // Extend back
      } else {
        // Stub towards next
        const stubEnd = i < xs.length - 1 ? (stemXs[i] + nextX) / 2 : stemXs[i] + 6;
        const tStub = xs.length > 1 ? (stubEnd - stemXs[0]) / (stemXs[stemXs.length - 1] - stemXs[0]) : 0;
        const stubEndY = y1 + (y2 - y1) * tStub + beamY1Off;
        els.push(
          <Line key={`beam-sec-${i}`}
            x1={stemXs[i]} y1={secY}
            x2={stubEnd} y2={stubEndY}
            stroke={color} strokeWidth={BEAM_THICK}
            strokeLinecap="butt" />
        );
      }
    }
  }

  return <G>{els}</G>;
}

/* ═══════════════════════════════════════════════════════════════
   TRIPLET BRACKET
   ═══════════════════════════════════════════════════════════════ */
function TripletBracket({ x1, x2, y, above }: { x1: number; x2: number; y: number; above: boolean }) {
  const bracketH = 5;
  const dir = above ? -1 : 1;
  const by = y + dir * 4;
  const ty = by + dir * bracketH;
  const mx = (x1 + x2) / 2;
  const textGap = 7;
  return (
    <G>
      {/* Left bracket arm */}
      <Line x1={x1} y1={by} x2={x1} y2={ty} stroke={STAFF_COLOR} strokeWidth={0.8} />
      <Line x1={x1} y1={ty} x2={mx - textGap} y2={ty} stroke={STAFF_COLOR} strokeWidth={0.8} />
      {/* Right bracket arm */}
      <Line x1={x2} y1={by} x2={x2} y2={ty} stroke={STAFF_COLOR} strokeWidth={0.8} />
      <Line x1={x2} y1={ty} x2={mx + textGap} y2={ty} stroke={STAFF_COLOR} strokeWidth={0.8} />
      {/* "3" label */}
      <SvgText x={mx} y={ty + (above ? -1 : 8)} fontSize={8} fontWeight="bold"
        fill={STAFF_COLOR} textAnchor="middle" fontFamily="serif">3</SvgText>
    </G>
  );
}

/* ═══════════════════════════════════════════════════════════════
   NOTE HEAD COLLISION DETECTION
   ═══════════════════════════════════════════════════════════════ */

/**
 * When two notes on the same staff (e.g. soprano & alto) are at the same X
 * position and only 1 diatonic step apart, their noteheads would overlap.
 *
 * Standard engraving rule for seconds:
 * - The higher note goes to the RIGHT of the shared stem position
 * - The lower note goes to the LEFT (default position)
 * - Both stems stay aligned (or nearly so)
 *
 * midi1 = the voice being rendered now, midi2 = its paired voice.
 * stemUp1 = true means midi1 is the upper voice (soprano/tenor).
 */
function computeNoteOffset(
  midi1: number, midi2: number, stemUp1: boolean
): { offset1: number; offset2: number } {
  const d1 = midiToDiatonic(midi1);
  const d2 = midiToDiatonic(midi2);
  const diff = Math.abs(d1 - d2);
  if (diff > 1) return { offset1: 0, offset2: 0 };
  // Notes are a second apart (adjacent).
  // Standard engraving: higher note LEFT (at stem), lower note RIGHT (offset).
  // Both stems share the same X so they align vertically.
  const offsetPx = NOTE_RX * 2 - 1;
  if (d1 > d2) {
    // midi1 is higher → stays at default (left); midi2 (lower) goes right
    return { offset1: 0, offset2: offsetPx };
  } else if (d1 < d2) {
    // midi2 is higher → stays at default; midi1 (lower) goes right
    return { offset1: offsetPx, offset2: 0 };
  }
  // Unison — offset the lower voice slightly right for visibility
  if (!stemUp1) return { offset1: offsetPx, offset2: 0 };
  return { offset1: 0, offset2: 0 };
}

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

interface Props {
  hymn: Hymn;
  activeParts: Record<VoicePart, boolean>;
  currentBeat: number;
  onSeek?: (beatMs: number) => void;
}

export default function SheetMusicView({ hymn, activeParts, currentBeat, onSeek }: Props) {
  const maxWidth = SCREEN_WIDTH - Spacing.lg * 2;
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

  // Build unified measures across all parts
  const { measures: unifiedMeasures, partMeasures } = useMemo(
    () => buildUnifiedMeasures(hymn),
    [hymn]
  );

  // Build systems with variable usable width
  const systems = useMemo(() => {
    const result: SystemLayout[] = [];
    let remaining = [...unifiedMeasures];
    let globalOffset = 0;
    let isFirst = true;

    while (remaining.length > 0) {
      const width = isFirst ? usableWidth : usableWidthSubsequent;
      const batch = buildSystemsFromMeasures(remaining, width);
      if (batch.length === 0) break;
      // Fix measureStartIdx relative to global
      const sys = batch[0];
      sys.measureStartIdx += globalOffset;
      result.push(sys);
      const usedCount = sys.measures.length;
      globalOffset += usedCount;
      remaining = remaining.slice(usedCount);
      isFirst = false;
    }
    return result;
  }, [unifiedMeasures, usableWidth, usableWidthSubsequent]);

  const tY = (midi: number) => noteY(midi, TREBLE_TOP, TREBLE_REF);
  const bY = (midi: number) => noteY(midi, bassTop, BASS_REF);

  // Build a unified beat timeline from ALL active voice parts for highlight tracking.
  // Each entry is { startMs, endMs } — the highlight covers whichever note is
  // sounding at the current time across any active voice.
  const allBeatEvents = useMemo(() => {
    const bps = hymn.tempo / 60;
    const events: { startMs: number; endMs: number }[] = [];
    const seen = new Set<string>();
    const parts: VoicePart[] = ['soprano', 'alto', 'tenor', 'bass'];
    for (const part of parts) {
      if (!activeParts[part]) continue;
      let b = 0;
      for (const n of hymn.voiceParts[part].notes) {
        if (!n.isRest && n.midi !== 0) {
          const startMs = (b / bps) * 1000;
          const endMs = ((b + n.duration) / bps) * 1000;
          const key = `${Math.round(startMs)}-${Math.round(endMs)}`;
          if (!seen.has(key)) {
            events.push({ startMs, endMs });
            seen.add(key);
          }
        }
        b += n.duration;
      }
    }
    events.sort((a, b) => a.startMs - b.startMs);
    return events;
  }, [hymn, activeParts]);

  // Beat positions based on soprano for lyrics alignment
  const sopranoNotes = hymn.voiceParts.soprano.notes;
  const beatPositions = useMemo(() => {
    const arr: number[] = [];
    let b = 0;
    for (const n of sopranoNotes) { arr.push(b); b += n.duration; }
    return arr;
  }, [sopranoNotes]);

  // Build a lookup for seek: maps X pixel ranges to beat times, per system
  const systemSeekMaps = useMemo(() => {
    return systems.map((sys, si) => {
      const isFirstSystem = si === 0;
      const sysPreambleW = isFirstSystem ? preambleW : subsequentPreambleW;
      const sf = sys.stretchFactor;
      const entries: { x: number; startMs: number }[] = [];
      let mx = sysPreambleW;
      const bps = hymn.tempo / 60;

      sys.measures.forEach((measure, mi) => {
        const unifiedMeasureIdx = sys.measureStartIdx + mi;
        const mw = (measure.naturalWidth + BAR_CLEARANCE) * sf;
        const noteAreaStart = mx + BAR_CLEARANCE / 2;
        const noteAreaWidth = mw - BAR_CLEARANCE;
        const parts: VoicePart[] = ['soprano', 'alto', 'tenor', 'bass'];

        for (const part of parts) {
          const pm = partMeasures[part][unifiedMeasureIdx];
          if (!pm) continue;
          const positions = computePartNotePositions(
            hymn.voiceParts[part].notes, pm, noteAreaStart, noteAreaWidth, measure.beats
          );
          for (const { x: nx, noteIdx: gIdx } of positions) {
            const note = hymn.voiceParts[part].notes[gIdx];
            if (!note || note.isRest || note.midi === 0) continue;
            let beatPos = 0;
            for (let k = 0; k < gIdx; k++) beatPos += hymn.voiceParts[part].notes[k].duration;
            entries.push({ x: nx, startMs: (beatPos / bps) * 1000 });
          }
        }
        mx += mw;
      });

      entries.sort((a, b) => a.x - b.x);
      // Deduplicate by similar X
      const deduped: { x: number; startMs: number }[] = [];
      for (const e of entries) {
        if (deduped.length === 0 || Math.abs(deduped[deduped.length - 1].x - e.x) > 2) {
          deduped.push(e);
        }
      }
      return deduped;
    });
  }, [systems, hymn, preambleW, subsequentPreambleW, partMeasures]);

  const handleSeek = useCallback((systemIdx: number, touchX: number) => {
    if (!onSeek) return;
    const seekMap = systemSeekMaps[systemIdx];
    if (!seekMap || seekMap.length === 0) return;
    // Find the closest note X to the touch position
    let closest = seekMap[0];
    let minDist = Math.abs(touchX - closest.x);
    for (let i = 1; i < seekMap.length; i++) {
      const dist = Math.abs(touchX - seekMap[i].x);
      if (dist < minDist) { minDist = dist; closest = seekMap[i]; }
    }
    onSeek(closest.startMs);
  }, [onSeek, systemSeekMaps]);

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
          <View key={si} style={styles.systemContainer}
            onStartShouldSetResponder={() => !!onSeek}
            onMoveShouldSetResponder={() => false}
            onResponderGrant={(e) => handleSeek(si, e.nativeEvent.locationX)}
            onResponderMove={(e) => handleSeek(si, e.nativeEvent.locationX)}
          >
            <Svg width={maxWidth} height={systemH} viewBox={`0 0 ${maxWidth} ${systemH}`}>

              {/* Staff lines */}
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

              {/* System brace line */}
              <Line x1={STAFF_PAD_LEFT} y1={TREBLE_TOP} x2={STAFF_PAD_LEFT} y2={bassTop + STAFF_H}
                stroke={STAFF_COLOR} strokeWidth={2.5} />

              {/* Clefs */}
              <TrebleClef x={clefX} staffTop={TREBLE_TOP} />
              <BassClef x={clefX} staffTop={bassTop} />

              {/* Key signature */}
              {keyInfo.count > 0 && (
                <G>
                  <KeySigAccidentals x={keySigStartX + KEY_SIG_NOTE_W / 2} staffTop={TREBLE_TOP} keySig={keySig} clef="treble" />
                  <KeySigAccidentals x={keySigStartX + KEY_SIG_NOTE_W / 2} staffTop={bassTop} keySig={keySig} clef="bass" />
                </G>
              )}

              {/* Time signature (first system only) */}
              {isFirstSystem && (
                <G>
                  <TimeSig x={timeSigX} staffTop={TREBLE_TOP} sig={hymn.timeSignature} />
                  <TimeSig x={timeSigX} staffTop={bassTop} sig={hymn.timeSignature} />
                </G>
              )}

              {/* Notes, ties, slurs, barlines */}
              {(() => {
                let mx = notesStartX;
                const allEls: React.ReactElement[] = [];

                sys.measures.forEach((measure, mi) => {
                  const unifiedMeasureIdx = sys.measureStartIdx + mi;
                  const mw = (measure.naturalWidth + BAR_CLEARANCE) * sf;
                  const noteAreaStart = mx + BAR_CLEARANCE / 2;
                  const noteAreaWidth = mw - BAR_CLEARANCE;

                  // Compute per-part note positions within this measure
                  const partPositions: Record<VoicePart, { x: number; noteIdx: number }[]> = {
                    soprano: [],
                    alto: [],
                    tenor: [],
                    bass: [],
                  };
                  const parts: VoicePart[] = ['soprano', 'alto', 'tenor', 'bass'];
                  for (const part of parts) {
                    const pm = partMeasures[part][unifiedMeasureIdx];
                    if (pm) {
                      partPositions[part] = computePartNotePositions(
                        hymn.voiceParts[part].notes, pm, noteAreaStart, noteAreaWidth, measure.beats
                      );
                    }
                  }

                  // Playback highlight — uses unified beat timeline (all active parts)
                  // Collect all note X positions in this measure for potential highlight
                  const bps = hymn.tempo / 60;
                  const measureNoteXs: { x: number; startMs: number; endMs: number }[] = [];
                  for (const part of parts) {
                    if (!activeParts[part]) continue;
                    for (const { x: nx, noteIdx: gIdx } of partPositions[part]) {
                      const note = hymn.voiceParts[part].notes[gIdx];
                      if (!note || note.isRest || note.midi === 0) continue;
                      // Compute absolute beat position for this note
                      let beatPos = 0;
                      for (let k = 0; k < gIdx; k++) {
                        beatPos += hymn.voiceParts[part].notes[k].duration;
                      }
                      const startMs = (beatPos / bps) * 1000;
                      const endMs = ((beatPos + note.duration) / bps) * 1000;
                      measureNoteXs.push({ x: nx, startMs, endMs });
                    }
                  }
                  // Find the currently active note(s) and draw highlight
                  if (currentBeat >= 0) {
                    const TOL = 15; // ms tolerance to prevent gaps between notes
                    const activeNotes = measureNoteXs.filter(
                      n => currentBeat >= n.startMs - TOL && currentBeat < n.endMs + TOL
                    );
                    if (activeNotes.length > 0) {
                      // Use the leftmost X of all active notes
                      const hlX = Math.min(...activeNotes.map(n => n.x));
                      allEls.push(
                        <Rect key={`hl-${si}-${mi}`}
                          x={hlX - NOTE_RX - 4} y={TREBLE_TOP - 4}
                          width={NOTE_RX * 2 + 8} height={bassTop + STAFF_H - TREBLE_TOP + 8}
                          fill={Colors.highlight} rx={3} />
                      );
                    }
                  }

                  // Helper to render notes for a voice part
                  const renderPartNotes = (
                    partKey: VoicePart,
                    partNotes: Note[],
                    positions: { x: number; noteIdx: number }[],
                    yFn: (midi: number) => number,
                    staffTop: number,
                    stemUp: boolean,
                    color: string,
                    pairedPartKey?: VoicePart,
                  ) => {
                    if (!activeParts[partKey]) return;

                    // Collect paired part positions for collision detection
                    const pairedPositions = pairedPartKey ? partPositions[pairedPartKey] : [];
                    const pairedNotes = pairedPartKey ? hymn.voiceParts[pairedPartKey].notes : [];

                    // Track which notes are in beam groups (skip individual flags for those)
                    const beamGroups = collectBeamGroups(positions, partNotes);
                    const beamedNoteIndices = new Set<number>();
                    for (const bg of beamGroups) {
                      for (const ni of bg.noteIndices) beamedNoteIndices.add(ni);
                    }

                    for (const { x: nx, noteIdx: globalIdx } of positions) {
                      const note = partNotes[globalIdx];
                      if (!note) continue;
                      const nt = getNoteType(note);

                      if (note.isRest || note.midi === 0) {
                        allEls.push(
                          <RestGlyph key={`${partKey}r${globalIdx}`}
                            x={nx} staffTop={staffTop} noteType={nt} />
                        );
                        continue;
                      }

                      let noteX = nx;
                      const noteYPos = yFn(note.midi);

                      // Check collision with paired part at same beat position
                      if (pairedPartKey && activeParts[pairedPartKey]) {
                        for (const pp of pairedPositions) {
                          if (Math.abs(pp.x - nx) < 2) {
                            const pairedNote = pairedNotes[pp.noteIdx];
                            if (pairedNote && !pairedNote.isRest && pairedNote.midi !== 0) {
                              // offset1 = this voice's offset, offset2 = paired voice's offset
                              const { offset1 } = computeNoteOffset(note.midi, pairedNote.midi, stemUp);
                              noteX = nx + offset1;
                            }
                            break;
                          }
                        }
                      }

                      allEls.push(<LedgerLines key={`${partKey}ll${globalIdx}`} x={noteX} y={noteYPos} staffTop={staffTop} />);

                      // If note is in a beam group, render just the head (no flag, no stem — beam handles it)
                      if (beamedNoteIndices.has(globalIdx)) {
                        const filled = !isOpen(nt);
                        allEls.push(
                          <G key={`${partKey}n${globalIdx}`}>
                            <Ellipse cx={noteX} cy={noteYPos} rx={NOTE_RX} ry={NOTE_RY}
                              fill={filled ? color : 'none'} stroke={color}
                              strokeWidth={filled ? 0.6 : 1.5} rotation={-15} origin={`${noteX},${noteYPos}`} />
                            {hasDot(nt) && <Ellipse cx={noteX + DOT_OFFSET} cy={noteYPos - 1} rx={1.8} ry={1.8} fill={color} />}
                          </G>
                        );
                      } else {
                        allEls.push(
                          <NoteGlyph key={`${partKey}n${globalIdx}`}
                            x={noteX} y={noteYPos} noteType={nt} color={color} stemUp={stemUp} />
                        );
                      }

                      // Tie
                      if (note.tieToNext) {
                        const nextNote = partNotes[globalIdx + 1];
                        if (nextNote && nextNote.midi !== 0) {
                          // Find next note's X position
                          let nextX: number | undefined;
                          // Check current measure first
                          for (const p of positions) {
                            if (p.noteIdx === globalIdx + 1) { nextX = p.x; break; }
                          }
                          // Check next measure in same system
                          if (nextX === undefined && mi + 1 < sys.measures.length) {
                            const nextMeasureIdx = unifiedMeasureIdx + 1;
                            const nextPm = partMeasures[partKey][nextMeasureIdx];
                            if (nextPm) {
                              const nextMw = (sys.measures[mi + 1].naturalWidth + BAR_CLEARANCE) * sf;
                              const nextNoteAreaStart = mx + mw + BAR_CLEARANCE / 2;
                              const nextNoteAreaWidth = nextMw - BAR_CLEARANCE;
                              const nextPositions = computePartNotePositions(
                                partNotes, nextPm, nextNoteAreaStart, nextNoteAreaWidth, sys.measures[mi + 1].beats
                              );
                              for (const p of nextPositions) {
                                if (p.noteIdx === globalIdx + 1) { nextX = p.x; break; }
                              }
                            }
                          }
                          if (nextX !== undefined) {
                            const y1 = yFn(note.midi);
                            const y2 = yFn(nextNote.midi);
                            const offset = stemUp ? -NOTE_RY - 3 : NOTE_RY + 3;
                            allEls.push(
                              <CurveLine
                                key={`tie-${partKey}-${globalIdx}`}
                                x1={noteX + NOTE_RX}
                                y1={y1 + offset}
                                x2={nextX - NOTE_RX}
                                y2={y2 + offset}
                                above={stemUp}
                                color={color}
                              />
                            );
                          }
                        }
                      }

                      // Slur
                      if (note.slurStart) {
                        let endIdx = globalIdx + 1;
                        while (endIdx < partNotes.length) {
                          if (partNotes[endIdx].slurEnd) break;
                          endIdx++;
                        }
                        if (endIdx < partNotes.length) {
                          // Find end X — could be in current or subsequent measure
                          let endX: number | undefined;
                          for (const p of positions) {
                            if (p.noteIdx === endIdx) { endX = p.x; break; }
                          }
                          // Check subsequent measures in same system
                          if (endX === undefined) {
                            for (let fmi = mi + 1; fmi < sys.measures.length; fmi++) {
                              const fMeasureIdx = unifiedMeasureIdx + (fmi - mi);
                              const fPm = partMeasures[partKey][fMeasureIdx];
                              if (!fPm) continue;
                              // Compute the measure X offset
                              let fMx = notesStartX;
                              for (let k = 0; k < fmi; k++) {
                                fMx += (sys.measures[k].naturalWidth + BAR_CLEARANCE) * sf;
                              }
                              const fMw = (sys.measures[fmi].naturalWidth + BAR_CLEARANCE) * sf;
                              const fNoteAreaStart = fMx + BAR_CLEARANCE / 2;
                              const fNoteAreaWidth = fMw - BAR_CLEARANCE;
                              const fPositions = computePartNotePositions(
                                partNotes, fPm, fNoteAreaStart, fNoteAreaWidth, sys.measures[fmi].beats
                              );
                              for (const p of fPositions) {
                                if (p.noteIdx === endIdx) { endX = p.x; break; }
                              }
                              if (endX !== undefined) break;
                            }
                          }
                          if (endX !== undefined) {
                            const endNote = partNotes[endIdx];
                            if (endNote && endNote.midi !== 0) {
                              const y1 = yFn(note.midi);
                              const y2 = yFn(endNote.midi);
                              const offset = stemUp ? -NOTE_RY - 5 : NOTE_RY + 5;
                              allEls.push(
                                <CurveLine
                                  key={`slur-${partKey}-${globalIdx}`}
                                  x1={noteX + NOTE_RX}
                                  y1={y1 + offset}
                                  x2={endX - NOTE_RX}
                                  y2={y2 + offset}
                                  above={stemUp}
                                  color={color}
                                />
                              );
                            }
                          }
                        }
                      }
                    }

                    // Render beam groups
                    for (const bg of beamGroups) {
                      const bgXs: number[] = [];
                      const bgYs: number[] = [];
                      const bgNotes: Note[] = [];
                      for (let i = 0; i < bg.noteIndices.length; i++) {
                        const ni = bg.noteIndices[i];
                        bgXs.push(bg.xs[i]);
                        bgYs.push(yFn(partNotes[ni].midi));
                        bgNotes.push(partNotes[ni]);
                      }
                      allEls.push(
                        <BeamGroup
                          key={`beam-${partKey}-${bg.noteIndices[0]}`}
                          xs={bgXs} ys={bgYs} stemUp={stemUp}
                          color={color} notes={bgNotes} />
                      );
                    }

                    // Render triplet brackets
                    // Look for groups of 3 notes where total duration equals 2 beats of the base
                    // (or where beamGroup marks them as triplets)
                    // Simple heuristic: 3 notes with equal unusual durations (e.g., 0.667)
                    for (let i = 0; i < positions.length - 2; i++) {
                      const n1 = partNotes[positions[i].noteIdx];
                      const n2 = partNotes[positions[i + 1].noteIdx];
                      const n3 = partNotes[positions[i + 2].noteIdx];
                      if (!n1 || !n2 || !n3) continue;
                      // Check for triplet: 3 equal-duration notes whose total is a round number
                      // e.g., three notes of duration 1/3 each = 1 beat total
                      const totalDur = n1.duration + n2.duration + n3.duration;
                      const avgDur = totalDur / 3;
                      const isTriplet = (
                        Math.abs(n1.duration - avgDur) < 0.01 &&
                        Math.abs(n2.duration - avgDur) < 0.01 &&
                        Math.abs(n3.duration - avgDur) < 0.01 &&
                        // Total should be a "round" number: 1, 2, etc.
                        Math.abs(totalDur - Math.round(totalDur)) < 0.05 &&
                        // And each note's duration is non-standard
                        Math.abs(avgDur * 3 - Math.round(avgDur * 3)) > 0.05
                      );
                      if (isTriplet) {
                        const x1 = positions[i].x;
                        const x2 = positions[i + 2].x;
                        const topY = stemUp
                          ? Math.min(yFn(n1.midi), yFn(n2.midi), yFn(n3.midi)) - STEM_LEN - 4
                          : Math.max(yFn(n1.midi), yFn(n2.midi), yFn(n3.midi)) + STEM_LEN + 4;
                        allEls.push(
                          <TripletBracket
                            key={`trip-${partKey}-${positions[i].noteIdx}`}
                            x1={x1} x2={x2} y={topY} above={stemUp} />
                        );
                        i += 2; // Skip past this triplet
                      }
                    }
                  };

                  // Render treble staff parts (soprano stems up, alto stems down)
                  renderPartNotes('soprano', hymn.voiceParts.soprano.notes, partPositions.soprano,
                    tY, TREBLE_TOP, true, VOICE_COLORS.soprano, 'alto');
                  renderPartNotes('alto', hymn.voiceParts.alto.notes, partPositions.alto,
                    tY, TREBLE_TOP, false, VOICE_COLORS.alto, 'soprano');

                  // Render bass staff parts (tenor stems up, bass stems down)
                  renderPartNotes('tenor', hymn.voiceParts.tenor.notes, partPositions.tenor,
                    bY, bassTop, true, VOICE_COLORS.tenor, 'bass');
                  renderPartNotes('bass', hymn.voiceParts.bass.notes, partPositions.bass,
                    bY, bassTop, false, VOICE_COLORS.bass, 'tenor');

                  // Lyrics (based on soprano note positions)
                  for (const { x: nx, noteIdx: globalIdx } of partPositions.soprano) {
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

                  // Barline at END of measure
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

                // Final double barline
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
