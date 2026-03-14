/**
 * Core types for the SDA Hymnal app
 */

/** The four standard SATB voice parts */
export type VoicePart = 'soprano' | 'alto' | 'tenor' | 'bass';

/**
 * Note duration type for rendering.
 * Maps to visual appearance:
 *  - 'whole' = open head, no stem (4 beats in 4/4)
 *  - 'half' = open head + stem (2 beats)
 *  - 'quarter' = filled head + stem (1 beat)
 *  - 'eighth' = filled head + stem + flag (0.5 beats)
 *  - 'sixteenth' = filled head + stem + double flag (0.25 beats)
 *  - 'dotted-half' = half + dot (3 beats)
 *  - 'dotted-quarter' = quarter + dot (1.5 beats)
 *  - 'dotted-eighth' = eighth + dot (0.75 beats)
 */
export type NoteType =
  | 'whole'
  | 'half'
  | 'quarter'
  | 'eighth'
  | 'sixteenth'
  | 'dotted-whole'
  | 'dotted-half'
  | 'dotted-quarter'
  | 'dotted-eighth';

/** A single note in a voice part */
export interface Note {
  /** MIDI note number (60 = middle C). 0 or undefined for rests. */
  midi: number;
  /** Duration in beats (for audio playback timing) */
  duration: number;
  /** Rest instead of a sounded note */
  isRest?: boolean;
  /** Visual note type for rendering (derived from duration if not set) */
  noteType?: NoteType;
  /** Lyric syllable aligned to this note (soprano only, for verse 1) */
  syllable?: string;
  /** Additional verse syllables: key = verse number (2, 3, 4...) */
  verseSyllables?: Record<number, string>;
  /** Whether this note is tied to the next note */
  tieToNext?: boolean;
  /** Whether this note starts a slur */
  slurStart?: boolean;
  /** Whether this note ends a slur */
  slurEnd?: boolean;
  /** Beam group ID: notes with the same beamGroup are beamed together */
  beamGroup?: number;
  /** Whether this note starts a new measure/bar */
  barBefore?: boolean;
  /** Triplet group ID: 3 notes sharing the same tripletGroup divide 2 beats */
  tripletGroup?: number;
  /** Tie target: index offset of the note this ties to (1 = next, 2 = two ahead, etc.) */
  tieSpan?: number;
  /** Pedal marking: 'start' = Ped. mark, 'end' = asterisk release */
  pedal?: 'start' | 'end';
}

/** Voice part audio data for a hymn */
export interface VoicePartData {
  /** Sequence of notes for this voice */
  notes: Note[];
}

/** A single verse or stanza of lyrics */
export interface Verse {
  number: number;
  lines: string[];
}

/** A section/theme that hymns can be grouped by */
export interface HymnSection {
  id: string;
  name: string;
  description?: string;
  /** Sort order for display */
  order: number;
}

/** The main hymn data structure */
export interface Hymn {
  /** Unique hymn number (e.g., 1-695 for SDA Hymnal) */
  number: number;
  /** Title of the hymn */
  title: string;
  /** Author/composer information */
  author?: string;
  /** Composer of the tune */
  composer?: string;
  /** Tune name */
  tuneName?: string;
  /** Time signature, e.g., "4/4", "3/4" */
  timeSignature: string;
  /** Key signature, e.g., "C", "G", "Bb" */
  keySignature: string;
  /** Tempo in BPM */
  tempo: number;
  /** All verses */
  verses: Verse[];
  /** Section/theme IDs this hymn belongs to */
  sectionIds: string[];
  /** The four voice parts for playback */
  voiceParts: {
    soprano: VoicePartData;
    alto: VoicePartData;
    tenor: VoicePartData;
    bass: VoicePartData;
  };
  /** 
   * Optional path to a sheet music image.
   * For production, this would be a bundled asset or URL.
   */
  sheetMusicImage?: string;
}

/** Display mode for the hymn viewer */
export type ViewMode = 'sheet' | 'lyrics';

/** Playback state */
export interface PlaybackState {
  isPlaying: boolean;
  /** Which voice parts are currently active */
  activeParts: Record<VoicePart, boolean>;
  /** Current beat position */
  currentBeat: number;
  /** Total beats in the hymn */
  totalBeats: number;
}

/* ═══════════════════════════════════════════════════════════════
   COMMUNITY & AUTH TYPES
   ═══════════════════════════════════════════════════════════════ */

/** User roles */
export type UserRole = 'regular' | 'power';

/** A registered user */
export interface AppUser {
  id: string;
  displayName: string;
  email: string;
  role: UserRole;
  createdAt: number;
}

/** Status of a suggested hymn */
export type SuggestionStatus = 'pending' | 'approved' | 'rejected';

/** A hymn suggestion submitted by a user */
export interface HymnSuggestion {
  id: string;
  /** The hymn data (without a final assigned number) */
  hymn: Omit<Hymn, 'number'> & { number?: number };
  /** Who submitted it */
  submittedBy: string;
  submittedByName: string;
  submittedAt: number;
  /** Current status */
  status: SuggestionStatus;
  /** Upvotes (user IDs) */
  upvotes: string[];
  /** Downvotes (user IDs) */
  downvotes: string[];
  /** Score = upvotes - downvotes */
  score: number;
  /** Optional review note from power user */
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: number;
}

/** Editor tab mode */
export type EditorTab = 'source' | 'score';
