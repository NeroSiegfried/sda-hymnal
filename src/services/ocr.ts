/**
 * OCR / Optical Music Recognition service
 *
 * Uses a multimodal LLM (OpenAI GPT-4o, Google Gemini, or Groq) to extract
 * structured music notation from sheet music images. Includes an in-app
 * voice separation engine that can split a combined treble+bass staff
 * into distinct S/A/T/B parts based on stem direction and pitch analysis.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { novaMultimodal, isNovaConfigured } from './nova';

/* ══════════════════════════════════════════════════════════════
   TYPES & CONSTANTS
   ══════════════════════════════════════════════════════════════ */

const OCR_PROVIDER_STORAGE = '@sda_hymnal_ocr_provider';

// Per-provider API key storage keys
const OCR_KEY_PREFIX = '@sda_hymnal_ocr_key_';
// Legacy single-key storage (migrated on first read)
const OCR_LEGACY_KEY = '@sda_hymnal_ocr_api_key';

export type OcrProvider = 'openai' | 'google' | 'groq' | 'nova';

export interface OcrResult {
  title: string;
  keySignature: string;
  timeSignature: string;
  tempo: number;
  soprano: string;
  alto: string;
  tenor: string;
  bass: string;
  lyrics: string;
  confidence: number;
  rawResponse?: string;
}

/** A note on one staff line with stem-direction metadata */
export interface StaffNote {
  pitch: string;     // e.g. "G4", "F#4", "R"
  duration: number;  // beats: 4=whole, 2=half, 1=quarter, 0.5=eighth
  stemUp: boolean;   // true = upper voice (soprano/tenor)
  tie?: boolean;
  barBefore?: boolean;
}

/* ══════════════════════════════════════════════════════════════
   PERSISTED SETTINGS — PER-PROVIDER API KEYS
   ══════════════════════════════════════════════════════════════ */

/** Set an API key for a specific provider */
export async function setOcrApiKeyForProvider(provider: OcrProvider, key: string): Promise<void> {
  await AsyncStorage.setItem(`${OCR_KEY_PREFIX}${provider}`, key);
}

/** Get the API key for a specific provider */
export async function getOcrApiKeyForProvider(provider: OcrProvider): Promise<string | null> {
  const key = await AsyncStorage.getItem(`${OCR_KEY_PREFIX}${provider}`);
  if (key) return key;

  // Migrate legacy single key: if per-provider key is missing, check legacy
  const legacy = await AsyncStorage.getItem(OCR_LEGACY_KEY);
  if (legacy) {
    // Save legacy key under the current active provider, then clear legacy
    await AsyncStorage.setItem(`${OCR_KEY_PREFIX}${provider}`, legacy);
    await AsyncStorage.removeItem(OCR_LEGACY_KEY);
    return legacy;
  }
  return null;
}

/** Clear the API key for a specific provider */
export async function clearOcrApiKeyForProvider(provider: OcrProvider): Promise<void> {
  await AsyncStorage.removeItem(`${OCR_KEY_PREFIX}${provider}`);
}

/** Convenience: get/set using the currently active provider */
export async function setOcrApiKey(key: string): Promise<void> {
  const provider = await getOcrProvider();
  await setOcrApiKeyForProvider(provider, key);
}

export async function getOcrApiKey(): Promise<string | null> {
  const provider = await getOcrProvider();
  return getOcrApiKeyForProvider(provider);
}

export async function clearOcrApiKey(): Promise<void> {
  const provider = await getOcrProvider();
  await clearOcrApiKeyForProvider(provider);
}

export async function setOcrProvider(provider: OcrProvider): Promise<void> {
  await AsyncStorage.setItem(OCR_PROVIDER_STORAGE, provider);
}

export async function getOcrProvider(): Promise<OcrProvider> {
  const p = await AsyncStorage.getItem(OCR_PROVIDER_STORAGE);
  return (p as OcrProvider) || 'groq';
}

/** Check if the currently selected provider has an API key configured */
export async function isOcrConfigured(): Promise<boolean> {
  const provider = await getOcrProvider();

  if (provider === 'nova') {
    return isNovaConfigured();
  }

  const key = await getOcrApiKeyForProvider(provider);
  return !!key && key.trim().length > 0;
}

/** Get all provider keys (for the settings modal) */
export async function getAllOcrApiKeys(): Promise<Record<OcrProvider, string>> {
  const [openai, google, groq] = await Promise.all([
    getOcrApiKeyForProvider('openai'),
    getOcrApiKeyForProvider('google'),
    getOcrApiKeyForProvider('groq'),
  ]);
  return {
    openai: openai || '',
    google: google || '',
    groq: groq || '',
    nova: '(uses AWS Settings credentials)',
  };
}

/** Save all provider keys at once */
export async function setAllOcrApiKeys(keys: Record<OcrProvider, string>): Promise<void> {
  await Promise.all([
    keys.openai ? setOcrApiKeyForProvider('openai', keys.openai) : clearOcrApiKeyForProvider('openai'),
    keys.google ? setOcrApiKeyForProvider('google', keys.google) : clearOcrApiKeyForProvider('google'),
    keys.groq ? setOcrApiKeyForProvider('groq', keys.groq) : clearOcrApiKeyForProvider('groq'),
    // Nova uses .env, not stored keys — no-op
  ]);
}

/* ══════════════════════════════════════════════════════════════
   IMAGE → BASE64
   ══════════════════════════════════════════════════════════════ */

async function imageToBase64(uri: string): Promise<string> {
  if (uri.startsWith('data:')) return uri;

  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  // Native: fallback to robust expo-file-system implementation
  const b64 = await FileSystem.readAsStringAsync(uri, {
    encoding: 'base64', // Literal string fallback to avoid type issues
  });
  return `data:image/jpeg;base64,${b64}`;
}

const SYSTEM_PROMPT = `You are a highly skilled music transcriber. Analyze the provided sheet music image and extract the musical notation into structured data.

Output ONLY valid JSON (no markdown fences, no explanation) with this schema:
{
  "title": "string — hymn/piece title if visible, otherwise 'Untitled'",
  "keySignature": "string — e.g. 'C', 'G', 'Bb', 'F#', 'Eb'",
  "timeSignature": "string — e.g. '4/4', '3/4', '6/8', '2/4'",
  "tempo": number — estimated BPM (default 100 if not visible),
  "soprano": "string — soprano notes, format: NoteName.Duration separated by spaces, | for barlines",
  "alto": "string — alto notes in same format, empty string if not visible",
  "tenor": "string — tenor notes in same format, empty string if not visible",
  "bass": "string — bass notes in same format, empty string if not visible",
  "trebleNotes": [{"pitch":"G4","duration":1,"stemUp":true,"tie":false,"barBefore":false}, ...],
  "bassNotes": [{"pitch":"D3","duration":1,"stemUp":true,"tie":false,"barBefore":false}, ...],
  "lyrics": "string — lyrics text, verses separated by blank lines, syllables joined with hyphens",
  "confidence": number — your confidence 0.0-1.0
}

Note format rules:
- Pitch: C4 D4 E4 F4 G4 A4 B4 (4 = middle-C octave). Sharps: C#4, Flats: Bb4.
- Duration: 4 = whole, 3 = dotted-half, 2 = half, 1.5 = dotted-quarter, 1 = quarter, 0.5 = eighth, 0.25 = sixteenth.
- Ties: append ~ in string format, set "tie":true in array format.
- Rests: R.1, R.2 in string; {"pitch":"R","duration":1,...} in array.
- Barlines: | in string; "barBefore":true in array for the first note of each new measure.
- Example soprano string: "G4.1 A4.1 B4.2 | C5.1 B4.0.5 A4.0.5 G4.2"

CRITICAL voice separation rules:
- Treble staff (top): soprano = notes with stems UP, alto = notes with stems DOWN.
- Bass staff (bottom): tenor = notes with stems UP, bass = notes with stems DOWN.
- In trebleNotes/bassNotes arrays, set stemUp based on the actual stem direction you observe.
- When only one voice is on a staff, stems may go either way — assign to soprano (treble) or bass (bass staff).

Transcribe ALL notes you can see. Set confidence accordingly.`;

/* ══════════════════════════════════════════════════════════════
   PROVIDER IMPLEMENTATIONS
   ══════════════════════════════════════════════════════════════ */

async function recognizeWithOpenAI(imageBase64: string, apiKey: string): Promise<OcrResult> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Please transcribe this sheet music into structured note data.' },
            { type: 'image_url', image_url: { url: imageBase64, detail: 'high' } },
          ],
        },
      ],
      max_tokens: 4096,
      temperature: 0.1,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    if (res.status === 401) throw new Error('Invalid API key. Check your OpenAI key in settings.');
    if (res.status === 429) throw new Error('Rate limit exceeded. Wait a moment and retry.');
    throw new Error(`OpenAI error (${res.status}): ${err}`);
  }

  const data = await res.json();
  return processLlmResponse(data.choices?.[0]?.message?.content || '');
}

async function recognizeWithGoogle(imageBase64: string, apiKey: string): Promise<OcrResult> {
  const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: SYSTEM_PROMPT + '\n\nPlease transcribe this sheet music into structured note data.' },
            { inline_data: { mime_type: 'image/jpeg', data: base64Data } },
          ],
        }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 4096 },
      }),
    },
  );

  if (!res.ok) {
    const err = await res.text();
    if (res.status === 400 || res.status === 403)
      throw new Error('Invalid API key. Check your Google AI key in settings.');
    throw new Error(`Google AI error (${res.status}): ${err}`);
  }

  const data = await res.json();
  return processLlmResponse(data.candidates?.[0]?.content?.parts?.[0]?.text || '');
}

async function recognizeWithGroq(imageBase64: string, apiKey: string): Promise<OcrResult> {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'meta-llama/llama-4-scout-17b-16e-instruct',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Please transcribe this sheet music into structured note data.' },
            { type: 'image_url', image_url: { url: imageBase64 } },
          ],
        },
      ],
      max_tokens: 4096,
      temperature: 0.1,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    if (res.status === 401) throw new Error('Invalid API key. Check your Groq key in settings.');
    if (res.status === 429) throw new Error('Rate limit exceeded. Wait a moment and retry.');
    throw new Error(`Groq error (${res.status}): ${err}`);
  }

  const data = await res.json();
  return processLlmResponse(data.choices?.[0]?.message?.content || '');
}

/* ══════════════════════════════════════════════════════════════
   RESPONSE PARSING + VOICE SEPARATION
   ══════════════════════════════════════════════════════════════ */

function extractJson(raw: string): any {
  let jsonStr = raw.trim();
  const m = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (m) jsonStr = m[1];
  return JSON.parse(jsonStr);
}

/**
 * Process the LLM response: parse JSON, validate against guardrails,
 * then run the in-app voice separator on the raw staff data if available.
 */
function processLlmResponse(raw: string): OcrResult {
  let p: any;
  try {
    p = extractJson(raw);
  } catch {
    throw new Error(
      'Failed to parse the AI response. The model returned invalid JSON.\nPlease try again or transcribe manually.',
    );
  }

  // ── Guardrail 1: Required fields must exist ──
  if (!p || typeof p !== 'object') {
    throw new Error('AI returned an empty or invalid response. Please try again.');
  }

  // ── Guardrail 2: Validate key/time signature ──
  const validKeys = ['C','G','D','A','E','B','F#','C#','F','Bb','Eb','Ab','Db','Gb','Cb',
                     'Am','Em','Bm','F#m','C#m','Dm','Gm','Cm','Fm'];
  if (p.keySignature && !validKeys.includes(p.keySignature)) {
    p.keySignature = 'C'; // fallback
    p.confidence = Math.min(p.confidence ?? 0.5, 0.3);
  }
  const validTimeSigs = ['4/4','3/4','2/4','6/8','9/8','12/8','3/2','2/2','3/8','2/8'];
  if (p.timeSignature && !validTimeSigs.includes(p.timeSignature)) {
    p.timeSignature = '4/4';
    p.confidence = Math.min(p.confidence ?? 0.5, 0.3);
  }

  // ── Guardrail 3: Tempo must be reasonable ──
  if (typeof p.tempo === 'number' && (p.tempo < 30 || p.tempo > 300)) {
    p.tempo = 100;
    p.confidence = Math.min(p.confidence ?? 0.5, 0.4);
  }

  // ── Guardrail 4: Validate note strings for valid pitch names ──
  const validateNoteString = (str: string, label: string): string => {
    if (!str || typeof str !== 'string') return '';
    // Check for obvious gibberish: if less than 30% of tokens are valid note tokens
    const tokens = str.trim().split(/\s+/);
    if (tokens.length === 0) return '';
    const validPitchPattern = /^(R|[A-Ga-g][#b]?\d)\.\d/;
    const validTokens = tokens.filter(t => t === '|' || t.endsWith('~') 
      ? validPitchPattern.test(t.slice(0, -1)) 
      : validPitchPattern.test(t));
    const validRatio = validTokens.length / tokens.length;
    if (validRatio < 0.3 && tokens.length > 3) {
      // Mostly garbage — discard this part
      console.warn(`OCR guardrail: ${label} had ${Math.round(validRatio*100)}% valid tokens, discarding.`);
      return '';
    }
    // Filter out individual bad tokens
    return tokens.filter(t => {
      if (t === '|') return true;
      const clean = t.endsWith('~') ? t.slice(0, -1) : t;
      return validPitchPattern.test(clean);
    }).join(' ');
  };

  // Start with the LLM's direct SATB strings as baseline
  let soprano = validateNoteString(p.soprano, 'soprano');
  let alto = validateNoteString(p.alto, 'alto');
  let tenor = validateNoteString(p.tenor, 'tenor');
  let bass = validateNoteString(p.bass, 'bass');

  // ── Guardrail 5: If no soprano notes at all, mark very low confidence ──
  if (!soprano && !alto && !tenor && !bass && 
      (!Array.isArray(p.trebleNotes) || p.trebleNotes.length === 0)) {
    p.confidence = 0.1;
  }

  // If we have raw staff notes with stem info, run our voice separator
  if (Array.isArray(p.trebleNotes) && p.trebleNotes.length > 0) {
    const treble = parseStaffNotes(p.trebleNotes);
    const bassArr = Array.isArray(p.bassNotes) ? parseStaffNotes(p.bassNotes) : [];

    const separated = separateVoices(treble, bassArr, p.timeSignature || '4/4');
    const sepSoprano = staffNotesToString(separated.soprano);
    const sepAlto = staffNotesToString(separated.alto);
    const sepTenor = staffNotesToString(separated.tenor);
    const sepBass = staffNotesToString(separated.bass);
    
    // Only use separated voices if they have meaningful content
    if (sepSoprano) soprano = sepSoprano;
    if (sepAlto) alto = sepAlto;
    if (sepTenor) tenor = sepTenor;
    if (sepBass) bass = sepBass;
  }

  // ── Guardrail 6: Validate lyrics aren't gibberish ──
  let lyrics = String(p.lyrics || '');
  if (lyrics.length > 0) {
    // Check for excessive non-ASCII or non-printable characters
    const printableRatio = lyrics.split('').filter(
      c => c.charCodeAt(0) >= 32 && c.charCodeAt(0) < 127 || c === '\n'
    ).length / lyrics.length;
    if (printableRatio < 0.7) {
      lyrics = ''; // Discard gibberish lyrics
      p.confidence = Math.min(p.confidence ?? 0.5, 0.3);
    }
    // Check for extremely repetitive text (sign of hallucination)
    const words = lyrics.split(/\s+/);
    if (words.length > 10) {
      const uniqueWords = new Set(words.map(w => w.toLowerCase()));
      if (uniqueWords.size < words.length * 0.15) {
        lyrics = ''; // Too repetitive = likely hallucination
        p.confidence = Math.min(p.confidence ?? 0.5, 0.2);
      }
    }
  }

  // ── Guardrail 7: Cap confidence based on content quality ──
  const sopranoNoteCount = soprano.split(/\s+/).filter(t => t !== '|').length;
  if (sopranoNoteCount < 4) {
    p.confidence = Math.min(p.confidence ?? 0.5, 0.3);
  }

  return {
    title: typeof p.title === 'string' ? p.title.slice(0, 200) : 'Untitled',
    keySignature: p.keySignature || 'C',
    timeSignature: p.timeSignature || '4/4',
    tempo: p.tempo || 100,
    soprano,
    alto,
    tenor,
    bass,
    lyrics,
    confidence: Math.min(1, Math.max(0, p.confidence ?? 0.5)),
    rawResponse: raw,
  };
}

function parseStaffNotes(arr: any[]): StaffNote[] {
  return arr.map((n: any) => ({
    pitch: String(n.pitch || 'R'),
    duration: Number(n.duration) || 1,
    stemUp: Boolean(n.stemUp),
    tie: Boolean(n.tie),
    barBefore: Boolean(n.barBefore),
  }));
}

/* ══════════════════════════════════════════════════════════════
   IN-APP VOICE SEPARATION ENGINE

   Takes raw staff data (treble + bass) and produces four distinct
   voice parts (SATB).

   Algorithm:
   1. Group notes into measures using barBefore markers
   2. Within each measure, split by stem direction (up = upper voice)
   3. When both voices present, align by beat offset and fill gaps
   4. When only one voice, assign by stem direction and rest-fill the other
   5. Validate pitch ordering (soprano > alto, tenor > bass)
   6. Pad all parts to equal total duration
   ══════════════════════════════════════════════════════════════ */

interface SeparatedVoices {
  soprano: StaffNote[];
  alto: StaffNote[];
  tenor: StaffNote[];
  bass: StaffNote[];
}

const PITCH_TO_SEMITONE: Record<string, number> = {
  'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11,
};

function pitchToMidi(pitch: string): number {
  if (!pitch || pitch.toUpperCase() === 'R') return 0;
  const match = pitch.match(/^([A-Ga-g])([#b]?)(\d)$/);
  if (!match) return 0;
  const [, letter, accidental, octaveStr] = match;
  const base = PITCH_TO_SEMITONE[letter.toUpperCase()] ?? 0;
  const acc = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  const octave = parseInt(octaveStr, 10);
  return (octave + 1) * 12 + base + acc;
}

/**
 * Split notes from one staff into upper and lower voices by stem direction.
 * For each measure, if both stem directions are present, interleave by
 * beat position and fill gaps with rests. If only one direction, assign
 * the whole measure to the appropriate voice and rest-fill the other.
 */
function splitStaffByStems(staffNotes: StaffNote[]): { upper: StaffNote[]; lower: StaffNote[] } {
  if (staffNotes.length === 0) return { upper: [], lower: [] };

  // Build measures
  const measures: StaffNote[][] = [];
  let cur: StaffNote[] = [];
  for (const note of staffNotes) {
    if (note.barBefore && cur.length > 0) {
      measures.push(cur);
      cur = [];
    }
    cur.push(note);
  }
  if (cur.length > 0) measures.push(cur);

  const upper: StaffNote[] = [];
  const lower: StaffNote[] = [];

  for (let mi = 0; mi < measures.length; mi++) {
    const measure = measures[mi];
    const isFirst = mi === 0;

    // Split into up-stem and down-stem groups with beat offsets
    const upBeats: { note: StaffNote; start: number; end: number }[] = [];
    const downBeats: { note: StaffNote; start: number; end: number }[] = [];
    let offset = 0;
    for (const n of measure) {
      const entry = { note: n, start: offset, end: offset + n.duration };
      if (n.stemUp) upBeats.push(entry); else downBeats.push(entry);
      offset += n.duration;
    }

    const hasBoth = upBeats.length > 0 && downBeats.length > 0;
    const barFlag = !isFirst || undefined;

    if (!hasBoth) {
      // Single voice — assign by stem direction
      const isUp = upBeats.length > 0;
      const beats = isUp ? upBeats : downBeats;

      for (let i = 0; i < beats.length; i++) {
        const { note } = beats[i];
        const bar = (i === 0 && barFlag) || undefined;
        if (isUp) {
          upper.push({ ...note, barBefore: bar });
          lower.push({ pitch: 'R', duration: note.duration, stemUp: false, barBefore: bar });
        } else {
          lower.push({ ...note, barBefore: bar });
          upper.push({ pitch: 'R', duration: note.duration, stemUp: true, barBefore: bar });
        }
      }
    } else {
      // Both voices — reconstruct each voice independently with measure-aligned rests
      // The up-stem notes become the upper voice; fill beat gaps with rests
      const totalBeats = measure.reduce((s, n) => s + n.duration, 0);

      const emitVoice = (
        beats: { note: StaffNote; start: number; end: number }[],
        target: StaffNote[],
        stemDir: boolean,
      ) => {
        let pos = 0;
        let firstEmit = true;
        for (const { note, start, end } of beats) {
          // Fill gap before this note
          if (start > pos + 0.001) {
            const gap = start - pos;
            const bar = (firstEmit && barFlag) || undefined;
            target.push({ pitch: 'R', duration: gap, stemUp: stemDir, barBefore: bar });
            firstEmit = false;
          }
          const bar = (firstEmit && barFlag) || undefined;
          target.push({ ...note, stemUp: stemDir, barBefore: bar });
          firstEmit = false;
          pos = end;
        }
        // Fill trailing gap
        if (pos < totalBeats - 0.001) {
          const gap = totalBeats - pos;
          const bar = (firstEmit && barFlag) || undefined;
          target.push({ pitch: 'R', duration: gap, stemUp: stemDir, barBefore: bar });
        }
      };

      emitVoice(upBeats, upper, true);
      emitVoice(downBeats, lower, false);
    }
  }

  return { upper, lower };
}

/**
 * Main voice separation: split treble into S+A, bass into T+B,
 * validate pitch ordering and equalize durations.
 */
function separateVoices(
  trebleNotes: StaffNote[],
  bassNotes: StaffNote[],
  timeSig: string,
): SeparatedVoices {
  const { upper: soprano, lower: alto } = splitStaffByStems(trebleNotes);
  const { upper: tenor, lower: bass } = splitStaffByStems(bassNotes);

  // Validate pitch ordering
  validatePitchOrder(soprano, alto);
  validatePitchOrder(tenor, bass);

  // Equalize total duration across all parts
  const durations = [soprano, alto, tenor, bass].map(
    part => part.reduce((s, n) => s + n.duration, 0)
  );
  const maxDur = Math.max(...durations);
  for (const part of [soprano, alto, tenor, bass]) {
    const partDur = part.reduce((s, n) => s + n.duration, 0);
    if (partDur < maxDur - 0.001) {
      part.push({ pitch: 'R', duration: maxDur - partDur, stemUp: true });
    }
  }

  return { soprano, alto, tenor, bass };
}

/**
 * If the upper voice is systematically lower-pitched than the lower voice,
 * swap their note data. Handles cases where the LLM mislabeled stems.
 */
function validatePitchOrder(upper: StaffNote[], lower: StaffNote[]): void {
  let inversions = 0;
  let total = 0;
  let ui = 0, li = 0;
  let uBeat = 0, lBeat = 0;

  while (ui < upper.length && li < lower.length) {
    const uMidi = pitchToMidi(upper[ui].pitch);
    const lMidi = pitchToMidi(lower[li].pitch);
    if (uMidi > 0 && lMidi > 0) {
      total++;
      if (uMidi < lMidi) inversions++;
    }
    const uEnd = uBeat + upper[ui].duration;
    const lEnd = lBeat + lower[li].duration;
    if (uEnd <= lEnd) { uBeat = uEnd; ui++; }
    if (lEnd <= uEnd) { lBeat = lEnd; li++; }
  }

  // If >60% inverted, swap
  if (total > 0 && inversions / total > 0.6) {
    for (let i = 0; i < Math.min(upper.length, lower.length); i++) {
      const tPitch = upper[i].pitch;
      const tDur = upper[i].duration;
      const tTie = upper[i].tie;
      upper[i].pitch = lower[i].pitch;
      upper[i].duration = lower[i].duration;
      upper[i].tie = lower[i].tie;
      lower[i].pitch = tPitch;
      lower[i].duration = tDur;
      lower[i].tie = tTie;
    }
  }
}

/** Convert StaffNote[] back to "NoteName.Duration" string format */
function staffNotesToString(notes: StaffNote[]): string {
  const parts: string[] = [];
  for (const n of notes) {
    if (n.barBefore && parts.length > 0) parts.push('|');
    const durStr = Number.isInteger(n.duration) ? String(n.duration) : n.duration.toString();
    const tieStr = n.tie ? '~' : '';
    parts.push(`${n.pitch}.${durStr}${tieStr}`);
  }
  return parts.join(' ');
}

/* ══════════════════════════════════════════════════════════════
   PUBLIC ENTRY POINT
   ══════════════════════════════════════════════════════════════ */

export async function recognizeSheetMusic(imageUri: string): Promise<OcrResult> {
  const provider = await getOcrProvider();

  if (provider === 'nova') {
    const b64 = await imageToBase64(imageUri);
    return recognizeWithNova(b64);
  }

  const apiKey = await getOcrApiKeyForProvider(provider);
  if (!apiKey) throw new Error('NO_API_KEY');

  const b64 = await imageToBase64(imageUri);

  switch (provider) {
    case 'google':
      return recognizeWithGoogle(b64, apiKey);
    case 'groq':
      return recognizeWithGroq(b64, apiKey);
    case 'openai':
    default:
      return recognizeWithOpenAI(b64, apiKey);
  }
}

/* ══════════════════════════════════════════════════════════════
   AMAZON NOVA PROVIDER
   ══════════════════════════════════════════════════════════════ */

async function recognizeWithNova(imageBase64: string): Promise<OcrResult> {
  // Strip data: prefix to get raw base64
  let raw = imageBase64;
  const m = raw.match(/^data:image\/\w+;base64,(.+)$/);
  if (m) raw = m[1];

  const response = await novaMultimodal({
    model: 'nova-2-lite',
    system: SYSTEM_PROMPT,
    prompt: 'Please transcribe this sheet music into structured note data.',
    imageBase64: raw,
    imageFormat: 'jpeg',
    maxTokens: 4096,
    temperature: 0.1,
  });

  return processLlmResponse(response.text);
}
