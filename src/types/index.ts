/**
 * Core types for the SDA Hymnal app
 */

/** The four standard SATB voice parts */
export type VoicePart = 'soprano' | 'alto' | 'tenor' | 'bass';

/** A single measure/note in a voice part for playback */
export interface Note {
  /** MIDI note number (60 = middle C) */
  midi: number;
  /** Duration in beats */
  duration: number;
  /** Rest instead of a sounded note */
  isRest?: boolean;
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
