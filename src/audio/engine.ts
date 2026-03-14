/**
 * Audio engine for playing hymn voice parts.
 *
 * Uses expo-av for native platforms and Web Audio API for web.
 * Generates sine-wave PCM audio, encodes as WAV, and plays.
 */

import { Platform } from 'react-native';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { File, Paths } from 'expo-file-system';
import { Note, VoicePart, VoicePartData } from '../types';

const SAMPLE_RATE = 22050;
const AMPLITUDE = 0.3;

/* ─── Synthesis ────────────────────────────────────────────── */

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function renderVoice(notes: Note[], tempo: number): Float32Array {
  const samplesPerBeat = Math.floor((60 / tempo) * SAMPLE_RATE);
  const totalBeats = notes.reduce((sum, n) => sum + n.duration, 0);
  const buffer = new Float32Array(totalBeats * samplesPerBeat);

  let offset = 0;
  for (const note of notes) {
    const noteSamples = Math.floor(note.duration * samplesPerBeat);
    if (!note.isRest && note.midi > 0) {
      const freq = midiToFreq(note.midi);
      for (let i = 0; i < noteSamples; i++) {
        const t = i / SAMPLE_RATE;
        const env = Math.min(1, i / 200) * Math.min(1, (noteSamples - i) / 200);
        buffer[offset + i] = Math.sin(2 * Math.PI * freq * t) * AMPLITUDE * env;
      }
    }
    offset += noteSamples;
  }
  return buffer;
}

function mixBuffers(buffers: Float32Array[]): Float32Array {
  if (buffers.length === 0) return new Float32Array(0);
  const len = Math.max(...buffers.map(b => b.length));
  const mix = new Float32Array(len);
  for (const buf of buffers) {
    for (let i = 0; i < buf.length; i++) mix[i] += buf[i];
  }
  if (buffers.length > 1) {
    for (let i = 0; i < len; i++) mix[i] /= buffers.length;
  }
  return mix;
}

/* ─── WAV encoding ─────────────────────────────────────────── */

function encodeWAV(samples: Float32Array): Uint8Array {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buf = new ArrayBuffer(44 + dataSize);
  const v = new DataView(buf);

  const w = (off: number, str: string) => { for (let i = 0; i < str.length; i++) v.setUint8(off + i, str.charCodeAt(i)); };
  w(0, 'RIFF');
  v.setUint32(4, 36 + dataSize, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, SAMPLE_RATE, true);
  v.setUint32(28, SAMPLE_RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, 'data');
  v.setUint32(40, dataSize, true);

  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
  return new Uint8Array(buf);
}

function uint8ToBase64(bytes: Uint8Array): string {
  const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < len ? bytes[i + 1] : 0;
    const b2 = i + 2 < len ? bytes[i + 2] : 0;
    result += CHARS[b0 >> 2];
    result += CHARS[((b0 & 3) << 4) | (b1 >> 4)];
    result += i + 1 < len ? CHARS[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    result += i + 2 < len ? CHARS[b2 & 63] : '=';
  }
  return result;
}

/* ─── Web Audio playback ───────────────────────────────────── */

class WebAudioPlayer {
  private ctx: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private startTime = 0;
  private pauseOffset = 0;
  private _isPlaying = false;
  private pcmData: Float32Array = new Float32Array(0);
  private _duration = 0;
  private statusCb: ((pos: number, playing: boolean) => void) | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  async load(pcm: Float32Array) {
    this.pcmData = pcm;
    this._duration = pcm.length / SAMPLE_RATE;
    this.ctx = this.ctx || new AudioContext({ sampleRate: SAMPLE_RATE });
    this.pauseOffset = 0;
    this._isPlaying = false;
  }

  async play() {
    if (!this.ctx || this._isPlaying) return;
    const audioBuffer = this.ctx.createBuffer(1, this.pcmData.length, SAMPLE_RATE);
    const channel = audioBuffer.getChannelData(0);
    channel.set(this.pcmData);
    this.source = this.ctx.createBufferSource();
    this.source.buffer = audioBuffer;
    this.source.connect(this.ctx.destination);
    this.source.start(0, this.pauseOffset);
    this.startTime = this.ctx.currentTime - this.pauseOffset;
    this._isPlaying = true;
    this.source.onended = () => {
      this._isPlaying = false;
      this.pauseOffset = 0;
      this.statusCb?.(0, false);
      this.stopTimer();
    };
    this.startTimer();
  }

  async pause() {
    if (!this.ctx || !this._isPlaying) return;
    this.pauseOffset = this.ctx.currentTime - this.startTime;
    this.source?.stop();
    this._isPlaying = false;
    this.stopTimer();
    this.statusCb?.(this.pauseOffset * 1000, false);
  }

  async stop() {
    if (this.source && this._isPlaying) {
      try { this.source.stop(); } catch { /* ignore */ }
    }
    this._isPlaying = false;
    this.pauseOffset = 0;
    this.stopTimer();
    this.statusCb?.(0, false);
  }

  async seek(posMs: number) {
    const wasPl = this._isPlaying;
    if (wasPl) await this.pause();
    this.pauseOffset = Math.max(0, Math.min(posMs / 1000, this._duration));
    this.statusCb?.(this.pauseOffset * 1000, false);
    if (wasPl) await this.play();
  }

  getDurationMs() { return this._duration * 1000; }

  onStatus(cb: (pos: number, playing: boolean) => void) { this.statusCb = cb; }

  private startTimer() {
    this.stopTimer();
    this.timer = setInterval(() => {
      if (this.ctx && this._isPlaying) {
        const pos = (this.ctx.currentTime - this.startTime) * 1000;
        this.statusCb?.(pos, true);
      }
    }, 100);
  }

  private stopTimer() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  async unload() {
    await this.stop();
    if (this.ctx) {
      try { await this.ctx.close(); } catch { /* ignore */ }
      this.ctx = null;
    }
  }
}

/* ─── Native playback (expo-av + expo-file-system) ─────────── */

class NativeAudioPlayer {
  private sound: Audio.Sound | null = null;
  private _duration = 0;
  private statusCb: ((pos: number, playing: boolean) => void) | null = null;

  async load(pcm: Float32Array) {
    if (this.sound) {
      await this.sound.unloadAsync();
      this.sound = null;
    }

    this._duration = (pcm.length / SAMPLE_RATE) * 1000;
    const wavBytes = encodeWAV(pcm);
    const base64 = uint8ToBase64(wavBytes);

    // Write WAV file using the expo-file-system File API (SDK 54+)
    const wavFile = new File(Paths.cache, 'hymn_playback.wav');
    if (wavFile.exists) {
      wavFile.delete();
    }
    wavFile.create();
    wavFile.write(base64, { encoding: 'base64' });

    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
    });

    const { sound } = await Audio.Sound.createAsync(
      { uri: wavFile.uri },
      { shouldPlay: false },
      (status: AVPlaybackStatus) => {
        if (status.isLoaded && this.statusCb) {
          this.statusCb(status.positionMillis, status.isPlaying);
        }
      }
    );
    this.sound = sound;
  }

  async play() { if (this.sound) await this.sound.playAsync(); }
  async pause() { if (this.sound) await this.sound.pauseAsync(); }
  async stop() {
    if (this.sound) {
      await this.sound.stopAsync();
      await this.sound.setPositionAsync(0);
    }
  }
  async seek(posMs: number) {
    if (this.sound) await this.sound.setPositionAsync(Math.max(0, Math.min(posMs, this._duration)));
  }
  getDurationMs() { return this._duration; }
  onStatus(cb: (pos: number, playing: boolean) => void) { this.statusCb = cb; }
  async unload() {
    if (this.sound) { await this.sound.unloadAsync(); this.sound = null; }
  }
}

/* ─── Public API ───────────────────────────────────────────── */

export interface HymnAudioEngine {
  prepare(
    voiceParts: Record<VoicePart, VoicePartData>,
    activeParts: Record<VoicePart, boolean>,
    tempo: number,
  ): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
  stop(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  getDurationMs(): number;
  onStatusUpdate(cb: (positionMs: number, isPlaying: boolean) => void): void;
  unload(): Promise<void>;
}

export function createHymnAudioEngine(): HymnAudioEngine {
  const player = Platform.OS === 'web' ? new WebAudioPlayer() : new NativeAudioPlayer();

  return {
    async prepare(voiceParts, activeParts, tempo) {
      const buffers: Float32Array[] = [];
      for (const part of ['soprano', 'alto', 'tenor', 'bass'] as VoicePart[]) {
        if (activeParts[part]) {
          buffers.push(renderVoice(voiceParts[part].notes, tempo));
        }
      }
      if (buffers.length === 0) return;
      const mixed = mixBuffers(buffers);
      await player.load(mixed);
    },
    play: () => player.play(),
    pause: () => player.pause(),
    stop: () => player.stop(),
    seek: (ms: number) => player.seek(ms),
    getDurationMs: () => player.getDurationMs(),
    onStatusUpdate: (cb) => player.onStatus(cb),
    unload: () => player.unload(),
  };
}
