/**
 * Nova Harmonizer Service
 *
 * Takes a melody (soprano line) and uses Amazon Nova to generate
 * a full SATB (4-part) harmony following music theory rules.
 *
 * The user inputs a simple melody, and Nova acts as a music theorist,
 * producing Alto, Tenor, and Bass parts that create beautiful harmony.
 */

import { novaText, NovaModel } from './nova';
import { Note } from '../types';

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

export interface HarmonyRequest {
  /** The melody notes in "PitchName.Duration" format (e.g. "C4.1 D4.1 E4.2 | F4.1 G4.1 A4.2") */
  melody: string;
  /** Key signature (e.g. "C", "G", "Bb") */
  keySignature: string;
  /** Time signature (e.g. "4/4", "3/4") */
  timeSignature: string;
  /** Tempo in BPM */
  tempo: number;
  /** Style hint (optional) */
  style?: 'hymnal' | 'classical' | 'chorale' | 'gospel';
  /** Which Nova model to use */
  model?: NovaModel;
}

export interface HarmonyResult {
  soprano: string;
  alto: string;
  tenor: string;
  bass: string;
  analysis: string;
  confidence: number;
}

/* ═══════════════════════════════════════════════════════════════
   SYSTEM PROMPT
   ═══════════════════════════════════════════════════════════════ */

const HARMONIZER_SYSTEM = `You are an expert music theorist and SATB arranger specializing in four-part hymnal harmony. Given a soprano melody, you will compose the Alto, Tenor, and Bass parts following these rules:

VOICE RANGES (strict):
- Soprano: C4 to G5
- Alto: G3 to D5
- Tenor: C3 to G4
- Bass: E2 to D4

HARMONY RULES:
1. No parallel fifths or octaves between any two voices.
2. Resolve leading tones (7th scale degree) upward to tonic.
3. Keep common tones when moving between chords.
4. Prefer stepwise (conjunct) motion in all parts; avoid leaps larger than a 5th unless musically necessary.
5. Voice spacing: soprano and alto should be within an octave; alto and tenor within an octave; tenor and bass can be up to a 12th apart.
6. Every beat should form a recognizable chord (I, ii, iii, IV, V, vi, vii°, V7, etc.) in the given key.
7. Strong cadences at phrase endings (V-I or V7-I for authentic, IV-I for plagal).
8. The bass voice should generally follow standard root-position progressions with occasional inversions for smooth bass lines.
9. Avoid voice crossing (soprano should always be highest, bass always lowest).
10. Use passing tones and suspensions sparingly for interest.

OUTPUT FORMAT:
Return ONLY valid JSON (no markdown fences, no extra text):
{
  "soprano": "string — the original melody echoed back in PitchName.Duration format",
  "alto": "string — alto part in same format",
  "tenor": "string — tenor part in same format",
  "bass": "string — bass part in same format",
  "analysis": "string — brief chord-by-chord analysis (e.g. 'I - IV - V - I')",
  "confidence": number — 0.0 to 1.0 how confident you are in the harmony quality
}

NOTE FORMAT:
- PitchName.Duration separated by spaces
- Duration: 4=whole, 3=dotted-half, 2=half, 1.5=dotted-quarter, 1=quarter, 0.5=eighth, 0.25=sixteenth
- Barlines: | between measures
- Rests: R.Duration
- Ties: append ~ to the note (e.g. C4.2~)
- All four parts MUST have the same total beat count.
- Keep the soprano part EXACTLY as provided (do not modify the melody).

Example:
Soprano input: "C4.1 E4.1 G4.1 C5.1 | B4.1 G4.1 E4.1 C4.1"
Key: C, Time: 4/4

Your output:
{
  "soprano": "C4.1 E4.1 G4.1 C5.1 | B4.1 G4.1 E4.1 C4.1",
  "alto": "E3.1 G3.1 C4.1 E4.1 | D4.1 B3.1 G3.1 E3.1",
  "tenor": "G3.1 C4.1 E4.1 G4.1 | G4.1 D4.1 C4.1 G3.1",
  "bass": "C3.1 C3.1 C3.1 C3.1 | G2.1 G2.1 C3.1 C3.1",
  "analysis": "I (root) - I (1st inv) - I (2nd inv) - I | V - V - I - I",
  "confidence": 0.85
}`;

/* ═══════════════════════════════════════════════════════════════
   VALIDATION
   ═══════════════════════════════════════════════════════════════ */

function validateNoteString(str: string, label: string): string {
  if (!str || typeof str !== 'string') return '';
  const tokens = str.trim().split(/\s+/);
  if (tokens.length === 0) return '';
  const validPitch = /^(R|[A-Ga-g][#b]?\d)\.\d/;
  const valid = tokens.filter(t => {
    if (t === '|') return true;
    const clean = t.endsWith('~') ? t.slice(0, -1) : t;
    return validPitch.test(clean);
  });
  if (valid.length < tokens.length * 0.5 && tokens.length > 2) {
    console.warn(`Harmonizer: ${label} had many invalid tokens, keeping valid ones.`);
  }
  return valid.join(' ');
}

function getTotalBeats(noteStr: string): number {
  return noteStr.trim().split(/\s+/)
    .filter(t => t !== '|')
    .reduce((sum, t) => {
      const clean = t.endsWith('~') ? t.slice(0, -1) : t;
      const parts = clean.split(/[./]/);
      const dur = parseFloat(parts.slice(1).join('.'));
      return sum + (isNaN(dur) ? 0 : dur);
    }, 0);
}

/* ═══════════════════════════════════════════════════════════════
   PUBLIC API
   ═══════════════════════════════════════════════════════════════ */

/**
 * Generate a 4-part SATB harmony from a melody using Amazon Nova.
 */
export async function harmonizeMelody(req: HarmonyRequest): Promise<HarmonyResult> {
  const styleHint = req.style
    ? `\nStyle: ${req.style} (adjust voicing and harmonic language accordingly)`
    : '';

  const prompt =
    `Harmonize this melody into 4-part SATB harmony.\n\n` +
    `Key: ${req.keySignature}\n` +
    `Time Signature: ${req.timeSignature}\n` +
    `Tempo: ${req.tempo} BPM\n` +
    styleHint + `\n\n` +
    `Soprano melody:\n${req.melody}\n\n` +
    `Generate the Alto, Tenor, and Bass parts. Remember to output ONLY valid JSON.`;

  const response = await novaText({
    model: req.model || 'nova-2-lite',
    system: HARMONIZER_SYSTEM,
    prompt,
    maxTokens: 4096,
    temperature: 0.3,
  });

  // Parse the JSON response
  let parsed: any;
  try {
    let jsonStr = response.text.trim();
    // Strip markdown fences if Nova wraps them
    const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (fenceMatch) jsonStr = fenceMatch[1];
    parsed = JSON.parse(jsonStr);
  } catch {
    throw new Error(
      'Nova returned invalid JSON. Please try again.\n\n' +
      'Raw response:\n' + response.text.slice(0, 500)
    );
  }

  // Validate each part
  const soprano = validateNoteString(parsed.soprano || req.melody, 'soprano');
  const alto = validateNoteString(parsed.alto || '', 'alto');
  const tenor = validateNoteString(parsed.tenor || '', 'tenor');
  const bass = validateNoteString(parsed.bass || '', 'bass');

  // Check beat alignment
  const melodyBeats = getTotalBeats(soprano);
  const altoBeats = getTotalBeats(alto);
  const tenorBeats = getTotalBeats(tenor);
  const bassBeats = getTotalBeats(bass);

  let confidence = parsed.confidence ?? 0.7;

  if (Math.abs(melodyBeats - altoBeats) > 0.5) {
    confidence = Math.min(confidence, 0.4);
    console.warn(`Beat mismatch: soprano=${melodyBeats}, alto=${altoBeats}`);
  }
  if (Math.abs(melodyBeats - tenorBeats) > 0.5) {
    confidence = Math.min(confidence, 0.4);
    console.warn(`Beat mismatch: soprano=${melodyBeats}, tenor=${tenorBeats}`);
  }
  if (Math.abs(melodyBeats - bassBeats) > 0.5) {
    confidence = Math.min(confidence, 0.4);
    console.warn(`Beat mismatch: soprano=${melodyBeats}, bass=${bassBeats}`);
  }

  if (!alto || !tenor || !bass) {
    confidence = Math.min(confidence, 0.2);
  }

  return {
    soprano,
    alto,
    tenor,
    bass,
    analysis: typeof parsed.analysis === 'string' ? parsed.analysis : '',
    confidence: Math.min(1, Math.max(0, confidence)),
  };
}

/**
 * Analyze a piece of sheet music: explain key, chords, theory concepts.
 * (Supports the "Nova Maestro" music theory tutor feature.)
 */
export async function analyzeMusic(opts: {
  soprano: string;
  alto?: string;
  tenor?: string;
  bass?: string;
  keySignature: string;
  timeSignature: string;
  model?: NovaModel;
}): Promise<string> {
  const parts = [
    `Soprano: ${opts.soprano}`,
    opts.alto ? `Alto: ${opts.alto}` : null,
    opts.tenor ? `Tenor: ${opts.tenor}` : null,
    opts.bass ? `Bass: ${opts.bass}` : null,
  ].filter(Boolean).join('\n');

  const response = await novaText({
    model: opts.model || 'nova-2-lite',
    system:
      'You are a music theory professor. Analyze the given piece and explain it clearly to a music student. ' +
      'Cover: key analysis, chord progressions, voice leading quality, cadences, form, and any notable features. ' +
      'Be educational and encouraging. Format with clear sections.',
    prompt:
      `Analyze this piece:\n\nKey: ${opts.keySignature}\nTime: ${opts.timeSignature}\n\n${parts}`,
    maxTokens: 2048,
    temperature: 0.4,
  });

  return response.text;
}
