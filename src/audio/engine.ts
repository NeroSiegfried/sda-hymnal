/**
 * Audio synthesis engine for playing hymn voice parts.
 *
 * Generates PCM WAV audio buffers for each voice part, mixes active parts,
 * and plays the result via expo-av.
 *
 * Simple sine-wave synth — good for learning melodies.
 * In production, swap in a soundfont-based engine for richer timbre.
 */

import { Audio } from 'expo-av';
import { File, Paths } from 'expo-file-system';
import { Note, VoicePart, VoicePartData } from '../types';

const SAMPLE_RATE = 22050;
const AMPLITUDE = 0.3;

/** Convert MIDI note number to frequency in Hz */
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Generate raw PCM samples (Float32) for a sequence of notes.
 */
function renderVoice(notes: Note[], tempo: number): Float32Array {
  const samplesPerBeat = Math.floor((60 / tempo) * SAMPLE_RATE);
  const totalBeats = notes.reduce((sum, n) => sum + n.duration, 0);
  const totalSamples = totalBeats * samplesPerBeat;
  const buffer = new Float32Array(totalSamples);

  let offset = 0;
  for (const note of notes) {
    const noteSamples = note.duration * samplesPerBeat;
    if (note.isRest || note.midi === 0) {
      offset += noteSamples;
      continue;
    }
    const freq = midiToFreq(note.midi);
    for (let i = 0; i < noteSamples; i++) {
      const t = i / SAMPLE_RATE;
      // Sine with envelope to reduce clicks
      const envelope = Math.min(1, i / 200) * Math.min(1, (noteSamples - i) / 200);
      buffer[offset + i] = Math.sin(2 * Math.PI * freq * t) * AMPLITUDE * envelope;
    }
    offset += noteSamples;
  }

  return buffer;
}

/**
 * Mix multiple Float32Array buffers together.
 */
function mixBuffers(buffers: Float32Array[]): Float32Array {
  if (buffers.length === 0) return new Float32Array(0);
  const maxLen = Math.max(...buffers.map(b => b.length));
  const mixed = new Float32Array(maxLen);
  for (const buf of buffers) {
    for (let i = 0; i < buf.length; i++) {
      mixed[i] += buf[i];
    }
  }
  // Normalize
  const count = buffers.length;
  if (count > 1) {
    for (let i = 0; i < mixed.length; i++) {
      mixed[i] /= count;
    }
  }
  return mixed;
}

/**
 * Encode Float32Array of PCM samples into WAV bytes (16-bit, mono).
 */
function encodeWAV(samples: Float32Array): Uint8Array {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const fileSize = 44 + dataSize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);

  // WAV header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, fileSize - 8, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);  // PCM
  view.setUint16(22, 1, true);  // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // PCM data
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    const val = s < 0 ? s * 0x8000 : s * 0x7FFF;
    view.setInt16(44 + i * 2, val, true);
  }

  return new Uint8Array(buffer);
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export interface HymnAudioEngine {
  prepare(
    voiceParts: Record<VoicePart, VoicePartData>,
    activeParts: Record<VoicePart, boolean>,
    tempo: number,
  ): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
  stop(): Promise<void>;
  getDurationMs(): number;
  onStatusUpdate(cb: (positionMs: number, isPlaying: boolean) => void): void;
  unload(): Promise<void>;
}

export function createHymnAudioEngine(): HymnAudioEngine {
  let sound: Audio.Sound | null = null;
  let durationMs = 0;
  let statusCallback: ((positionMs: number, isPlaying: boolean) => void) | null = null;

  return {
    async prepare(voiceParts, activeParts, tempo) {
      if (sound) {
        await sound.unloadAsync();
        sound = null;
      }

      const buffers: Float32Array[] = [];
      const parts: VoicePart[] = ['soprano', 'alto', 'tenor', 'bass'];
      for (const part of parts) {
        if (activeParts[part]) {
          buffers.push(renderVoice(voiceParts[part].notes, tempo));
        }
      }

      if (buffers.length === 0) return;

      const mixed = mixBuffers(buffers);
      durationMs = (mixed.length / SAMPLE_RATE) * 1000;

      // Encode to WAV bytes and write using new expo-file-system API
      const wavBytes = encodeWAV(mixed);
      const wavFile = new File(Paths.cache, 'hymn_playback.wav');
      
      // Delete existing file if present
      if (wavFile.exists) {
        wavFile.delete();
      }
      wavFile.create();
      wavFile.write(wavBytes);

      // Set audio mode and load
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: wavFile.uri },
        { shouldPlay: false },
        (status) => {
          if (status.isLoaded && statusCallback) {
            statusCallback(status.positionMillis, status.isPlaying);
          }
        }
      );
      sound = newSound;
    },

    async play() {
      if (sound) await sound.playAsync();
    },

    async pause() {
      if (sound) await sound.pauseAsync();
    },

    async stop() {
      if (sound) {
        await sound.stopAsync();
        await sound.setPositionAsync(0);
      }
    },

    getDurationMs() {
      return durationMs;
    },

    onStatusUpdate(cb) {
      statusCallback = cb;
    },

    async unload() {
      if (sound) {
        await sound.unloadAsync();
        sound = null;
      }
    },
  };
}
