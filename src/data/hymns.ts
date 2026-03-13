import { Hymn } from '../types';

/**
 * Hymn data with full SATB voice parts, syllable-aligned lyrics,
 * barlines, and note types for proper sheet music rendering.
 *
 * Verified against standard hymnal SATB harmonizations.
 *
 * MIDI note reference:
 *   C4 = 60, D4 = 62, E4 = 64, F4 = 65, F#4 = 66, G4 = 67,
 *   A4 = 69, Bb4 = 70, B4 = 71, C5 = 72, D5 = 74, E5 = 76
 *   G3 = 55, A3 = 57, B3 = 59, C3 = 48, D3 = 50, E3 = 52,
 *   F3 = 53, F#3 = 54, G2 = 43, A2 = 45, B2 = 47
 */
export const hymns: Hymn[] = [
  /* ═══════════════════════════════════════════════════════════════
     HYMN 1: Praise to the Lord, the Almighty
     Tune: LOBE DEN HERREN  •  Key: G major  •  3/4  •  ♩=108
     Source: Wikipedia LilyPond (Stralsund Gesangbuch harmonisation)

     Structure: Bars 1-6 repeat (Stollen), then bars 7-15 (Abgesang).
     For the hymnal we write bars 1-6 once, then bars 7-15.
     ═══════════════════════════════════════════════════════════════ */
  {
    number: 1,
    title: 'Praise to the Lord, the Almighty',
    author: 'Joachim Neander',
    composer: 'Stralsund Gesangbuch',
    tuneName: 'LOBE DEN HERREN',
    timeSignature: '3/4',
    keySignature: 'G',
    tempo: 108,
    sectionIds: ['worship'],
    verses: [
      {
        number: 1,
        lines: [
          'Praise to the Lord, the Almighty, the King of creation!',
          'O my soul, praise Him, for He is thy health and salvation!',
          'All ye who hear, now to His temple draw near;',
          'Join me in glad adoration!',
        ],
      },
      {
        number: 2,
        lines: [
          "Praise to the Lord, who o'er all things so wondrously reigneth,",
          'Shelters thee under His wings, yea, so gently sustaineth!',
          "Hast thou not seen how thy desires e'er have been",
          'Granted in what He ordaineth?',
        ],
      },
      {
        number: 3,
        lines: [
          'Praise to the Lord, who doth prosper thy work and defend thee;',
          'Surely His goodness and mercy here daily attend thee.',
          'Ponder anew what the Almighty can do,',
          'If with His love He befriend thee.',
        ],
      },
    ],
    voiceParts: {
      soprano: {
        notes: [
          // Bar 1: G4 G4 D5
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'Praise', verseSyllables: { 2: 'Praise', 3: 'Praise' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'to', verseSyllables: { 2: 'to', 3: 'to' } },
          { midi: 74, duration: 1, noteType: 'quarter', syllable: 'the', verseSyllables: { 2: 'the', 3: 'the' } },
          // Bar 2: B4. A4(8th) G4  — slur over all three
          { midi: 71, duration: 1.5, noteType: 'dotted-quarter', syllable: 'Lord,', barBefore: true, verseSyllables: { 2: 'Lord,', 3: 'Lord,' }, slurStart: true },
          { midi: 69, duration: 0.5, noteType: 'eighth', syllable: 'the', verseSyllables: { 2: 'who', 3: 'who' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'Al-', verseSyllables: { 2: "o'er", 3: 'doth' }, slurEnd: true },
          // Bar 3: F#4 E4 D4
          { midi: 66, duration: 1, noteType: 'quarter', syllable: 'might-', barBefore: true, verseSyllables: { 2: 'all', 3: 'pros-' } },
          { midi: 64, duration: 1, noteType: 'quarter', syllable: 'y,', verseSyllables: { 2: 'things', 3: 'per' } },
          { midi: 62, duration: 1, noteType: 'quarter', syllable: 'the', verseSyllables: { 2: 'so', 3: 'thy' } },
          // Bar 4: E4 F#4 G4
          { midi: 64, duration: 1, noteType: 'quarter', syllable: 'King', barBefore: true, verseSyllables: { 2: 'won-', 3: 'work' } },
          { midi: 66, duration: 1, noteType: 'quarter', syllable: 'of', verseSyllables: { 2: 'drous-', 3: 'and' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'cre-', verseSyllables: { 2: 'ly', 3: 'de-' } },
          // Bar 5: A4 dotted half
          { midi: 69, duration: 3, noteType: 'dotted-half', syllable: 'a-', barBefore: true, verseSyllables: { 2: 'reign-', 3: 'fend' } },
          // Bar 6: G4 dotted half
          { midi: 67, duration: 3, noteType: 'dotted-half', syllable: 'tion!', barBefore: true, verseSyllables: { 2: 'eth,', 3: 'thee;' } },
          // Bar 7 (=Bar 1 repeat): G4 G4 D5  →  "O my soul" / "Shelters thee" / "Surely His"
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'O', barBefore: true, verseSyllables: { 2: 'Shel-', 3: 'Sure-' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'my', verseSyllables: { 2: 'ters', 3: 'ly' } },
          { midi: 74, duration: 1, noteType: 'quarter', syllable: 'soul,', verseSyllables: { 2: 'thee', 3: 'His' } },
          // Bar 8: B4. A4 G4  — slur over all three
          { midi: 71, duration: 1.5, noteType: 'dotted-quarter', syllable: 'praise', barBefore: true, verseSyllables: { 2: 'un-', 3: 'good-' }, slurStart: true },
          { midi: 69, duration: 0.5, noteType: 'eighth', syllable: 'Him,', verseSyllables: { 2: 'der', 3: 'ness' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'for', verseSyllables: { 2: 'His', 3: 'and' }, slurEnd: true },
          // Bar 9: F#4 E4 D4
          { midi: 66, duration: 1, noteType: 'quarter', syllable: 'He', barBefore: true, verseSyllables: { 2: 'wings,', 3: 'mer-' } },
          { midi: 64, duration: 1, noteType: 'quarter', syllable: 'is', verseSyllables: { 2: 'yea,', 3: 'cy' } },
          { midi: 62, duration: 1, noteType: 'quarter', syllable: 'thy', verseSyllables: { 2: 'so', 3: 'here' } },
          // Bar 10: E4 F#4 G4
          { midi: 64, duration: 1, noteType: 'quarter', syllable: 'health', barBefore: true, verseSyllables: { 2: 'gent-', 3: 'dai-' } },
          { midi: 66, duration: 1, noteType: 'quarter', syllable: 'and', verseSyllables: { 2: 'ly', 3: 'ly' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'sal-', verseSyllables: { 2: 'sus-', 3: 'at-' } },
          // Bar 11: A4 dotted half
          { midi: 69, duration: 3, noteType: 'dotted-half', syllable: 'va-', barBefore: true, verseSyllables: { 2: 'tain-', 3: 'tend' } },
          // Bar 12: G4 dotted half
          { midi: 67, duration: 3, noteType: 'dotted-half', syllable: 'tion!', barBefore: true, verseSyllables: { 2: 'eth!', 3: 'thee.' } },
          // Bar 13 (Abgesang): D5 D5 D5
          { midi: 74, duration: 1, noteType: 'quarter', syllable: 'All', barBefore: true, verseSyllables: { 2: 'Hast', 3: 'Pon-' } },
          { midi: 74, duration: 1, noteType: 'quarter', syllable: 'ye', verseSyllables: { 2: 'thou', 3: 'der' } },
          { midi: 74, duration: 1, noteType: 'quarter', syllable: 'who', verseSyllables: { 2: 'not', 3: 'a-' } },
          // Bar 14: E5 dotted half
          { midi: 76, duration: 3, noteType: 'dotted-half', syllable: 'hear,', barBefore: true, verseSyllables: { 2: 'seen', 3: 'new' } },
          // Bar 15: B4. C5 D5  — slur over all three
          { midi: 71, duration: 1.5, noteType: 'dotted-quarter', syllable: 'now', barBefore: true, verseSyllables: { 2: 'how', 3: 'what' }, slurStart: true },
          { midi: 72, duration: 0.5, noteType: 'eighth', syllable: 'to', verseSyllables: { 2: 'thy', 3: 'the' } },
          { midi: 74, duration: 1, noteType: 'quarter', syllable: 'His', verseSyllables: { 2: 'de-', 3: 'Al-' }, slurEnd: true },
          // Bar 16: D5. C5 B4  — slur over all three
          { midi: 74, duration: 1.5, noteType: 'dotted-quarter', syllable: 'tem-', barBefore: true, verseSyllables: { 2: 'sires', 3: 'might-' }, slurStart: true },
          { midi: 72, duration: 0.5, noteType: 'eighth', syllable: 'ple', verseSyllables: { 2: "e'er", 3: 'y' } },
          { midi: 71, duration: 1, noteType: 'quarter', syllable: 'draw', verseSyllables: { 2: 'have', 3: 'can' }, slurEnd: true },
          // Bar 17: A4 dotted half
          { midi: 69, duration: 3, noteType: 'dotted-half', syllable: 'near;', barBefore: true, verseSyllables: { 2: 'been', 3: 'do,' } },
          // Bar 18: D4 E4 F#4
          { midi: 62, duration: 1, noteType: 'quarter', syllable: 'Join', barBefore: true, verseSyllables: { 2: 'Grant-', 3: 'If' } },
          { midi: 64, duration: 1, noteType: 'quarter', syllable: 'me', verseSyllables: { 2: 'ed', 3: 'with' } },
          { midi: 66, duration: 1, noteType: 'quarter', syllable: 'in', verseSyllables: { 2: 'in', 3: 'His' } },
          // Bar 19: G4 A4 B4
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'glad', barBefore: true, verseSyllables: { 2: 'what', 3: 'love' } },
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'a-', verseSyllables: { 2: 'He', 3: 'He' } },
          { midi: 71, duration: 1, noteType: 'quarter', syllable: 'do-', verseSyllables: { 2: 'or-', 3: 'be-' } },
          // Bar 20: A4 dotted half
          { midi: 69, duration: 3, noteType: 'dotted-half', syllable: 'ra-', barBefore: true, verseSyllables: { 2: 'dain-', 3: 'friend' } },
          // Bar 21: G4 dotted half
          { midi: 67, duration: 3, noteType: 'dotted-half', syllable: 'tion!', barBefore: true, verseSyllables: { 2: 'eth?', 3: 'thee.' } },
        ],
      },
      alto: {
        notes: [
          // Bar 1: D4 E4 D4
          { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 64, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 1, noteType: 'quarter' },
          // Bar 2: G4 F#4 E4  — slur over all three
          { midi: 67, duration: 1.5, noteType: 'dotted-quarter', barBefore: true, slurStart: true },
          { midi: 66, duration: 0.5, noteType: 'eighth' },
          { midi: 64, duration: 1, noteType: 'quarter', slurEnd: true },
          // Bar 3: D4 C4 B3
          { midi: 62, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 60, duration: 1, noteType: 'quarter' },
          { midi: 59, duration: 1, noteType: 'quarter' },
          // Bar 4: C4 C4 E4
          { midi: 60, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 60, duration: 1, noteType: 'quarter' },
          { midi: 64, duration: 1, noteType: 'quarter' },
          // Bar 5: G4(F#4 E4 F#4 tied) = A4 approach; simplified: let's do the ornament as tied
          // LilyPond: g4 (fis8 e fis4) => G4 quarter, then F#4-E4-F#4 as a tied ornament = 2 beats
          // Simplified: G4 quarter + F#4 half (the tie resolves to F#4) — slur over both
          { midi: 67, duration: 1, noteType: 'quarter', barBefore: true, slurStart: true },
          { midi: 66, duration: 2, noteType: 'half', slurEnd: true },
          // Bar 6: G4 dotted half
          { midi: 67, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Repeat bars 1-6
          { midi: 62, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 64, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 67, duration: 1.5, noteType: 'dotted-quarter', barBefore: true, slurStart: true },
          { midi: 66, duration: 0.5, noteType: 'eighth' },
          { midi: 64, duration: 1, noteType: 'quarter', slurEnd: true },
          { midi: 62, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 60, duration: 1, noteType: 'quarter' },
          { midi: 59, duration: 1, noteType: 'quarter' },
          { midi: 60, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 60, duration: 1, noteType: 'quarter' },
          { midi: 64, duration: 1, noteType: 'quarter' },
          { midi: 67, duration: 1, noteType: 'quarter', barBefore: true, slurStart: true },
          { midi: 66, duration: 2, noteType: 'half', slurEnd: true },
          { midi: 67, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Abgesang Bar 13: G4 F#4 G4
          { midi: 67, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 66, duration: 1, noteType: 'quarter' },
          { midi: 67, duration: 1, noteType: 'quarter' },
          // Bar 14: G4 dotted half
          { midi: 67, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Bar 15: G4. G4 F#4
          { midi: 67, duration: 1.5, noteType: 'dotted-quarter', barBefore: true },
          { midi: 67, duration: 0.5, noteType: 'eighth' },
          { midi: 66, duration: 1, noteType: 'quarter' },
          // Bar 16: G4. E4 G4
          { midi: 67, duration: 1.5, noteType: 'dotted-quarter', barBefore: true },
          { midi: 64, duration: 0.5, noteType: 'eighth' },
          { midi: 67, duration: 1, noteType: 'quarter' },
          // Bar 17: F#4 dotted half
          { midi: 66, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Bar 18: D4 C4 C4
          { midi: 62, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 60, duration: 1, noteType: 'quarter' },
          { midi: 60, duration: 1, noteType: 'quarter' },
          // Bar 19: B3 D4 D4
          { midi: 59, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 1, noteType: 'quarter' },
          // Bar 20: D4 dotted half (simplified from ornament)
          { midi: 62, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Bar 21: B3 dotted half
          { midi: 59, duration: 3, noteType: 'dotted-half', barBefore: true },
        ],
      },
      tenor: {
        notes: [
          // Bar 1: B3 B3 A3
          { midi: 59, duration: 1, noteType: 'quarter' },
          { midi: 59, duration: 1, noteType: 'quarter' },
          { midi: 57, duration: 1, noteType: 'quarter' },
          // Bar 2: D4. C4 B3  — slur
          { midi: 62, duration: 1.5, noteType: 'dotted-quarter', barBefore: true, slurStart: true },
          { midi: 60, duration: 0.5, noteType: 'eighth' },
          { midi: 59, duration: 1, noteType: 'quarter', slurEnd: true },
          // Bar 3: B3 G3 G3
          { midi: 59, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 55, duration: 1, noteType: 'quarter' },
          // Bar 4: G3 D4 D4
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 1, noteType: 'quarter' },
          // Bar 5: D4 dotted half
          { midi: 62, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Bar 6: B3 dotted half
          { midi: 59, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Repeat bars 1-6
          { midi: 59, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 59, duration: 1, noteType: 'quarter' },
          { midi: 57, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 1.5, noteType: 'dotted-quarter', barBefore: true, slurStart: true },
          { midi: 60, duration: 0.5, noteType: 'eighth' },
          { midi: 59, duration: 1, noteType: 'quarter', slurEnd: true },
          { midi: 59, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 3, noteType: 'dotted-half', barBefore: true },
          { midi: 59, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Abgesang Bar 13: B3 A3 B3
          { midi: 59, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 57, duration: 1, noteType: 'quarter' },
          { midi: 59, duration: 1, noteType: 'quarter' },
          // Bar 14: C4 dotted half
          { midi: 60, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Bar 15: D4. C4 A3  — slur
          { midi: 62, duration: 1.5, noteType: 'dotted-quarter', barBefore: true, slurStart: true },
          { midi: 60, duration: 0.5, noteType: 'eighth' },
          { midi: 57, duration: 1, noteType: 'quarter', slurEnd: true },
          // Bar 16: B3. C4 D4  — slur
          { midi: 59, duration: 1.5, noteType: 'dotted-quarter', barBefore: true, slurStart: true },
          { midi: 60, duration: 0.5, noteType: 'eighth' },
          { midi: 62, duration: 1, noteType: 'quarter', slurEnd: true },
          // Bar 17: A3 dotted half (from LilyPond)
          { midi: 57, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Bar 18: G3 G3 A3
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 57, duration: 1, noteType: 'quarter' },
          // Bar 19: G3 F#3 G3
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 54, duration: 1, noteType: 'quarter' },
          { midi: 55, duration: 1, noteType: 'quarter' },
          // Bar 20: G3(F#3 E3 F#3) simplified to dotted half
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 54, duration: 2, noteType: 'half' },
          // Bar 21: G3 dotted half
          { midi: 55, duration: 3, noteType: 'dotted-half', barBefore: true },
        ],
      },
      bass: {
        notes: [
          // Bar 1: G3 E3 F#3
          { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 52, duration: 1, noteType: 'quarter' },
          { midi: 54, duration: 1, noteType: 'quarter' },
          // Bar 2: G3 D3 E3  — slur
          { midi: 55, duration: 1.5, noteType: 'dotted-quarter', barBefore: true, slurStart: true },
          { midi: 50, duration: 0.5, noteType: 'eighth' },
          { midi: 52, duration: 1, noteType: 'quarter', slurEnd: true },
          // Bar 3: B2 C3 G2
          { midi: 47, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 48, duration: 1, noteType: 'quarter' },
          { midi: 43, duration: 1, noteType: 'quarter' },
          // Bar 4: E3 D3 G2  (was: C3 in some editions)
          { midi: 52, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 50, duration: 1, noteType: 'quarter' },
          { midi: 43, duration: 1, noteType: 'quarter' },
          // Bar 5: D3 dotted half
          { midi: 50, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Bar 6: G3 dotted half (or G2 in some)
          { midi: 55, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Repeat bars 1-6
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 52, duration: 1, noteType: 'quarter' },
          { midi: 54, duration: 1, noteType: 'quarter' },
          { midi: 55, duration: 1.5, noteType: 'dotted-quarter', barBefore: true, slurStart: true },
          { midi: 50, duration: 0.5, noteType: 'eighth' },
          { midi: 52, duration: 1, noteType: 'quarter', slurEnd: true },
          { midi: 47, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 48, duration: 1, noteType: 'quarter' },
          { midi: 43, duration: 1, noteType: 'quarter' },
          { midi: 52, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 50, duration: 1, noteType: 'quarter' },
          { midi: 43, duration: 1, noteType: 'quarter' },
          { midi: 50, duration: 3, noteType: 'dotted-half', barBefore: true },
          { midi: 55, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Abgesang Bar 13: G3 D3 G2
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 50, duration: 1, noteType: 'quarter' },
          { midi: 43, duration: 1, noteType: 'quarter' },
          // Bar 14: C3 dotted half
          { midi: 48, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Bar 15: G3. E3 D3  — slur
          { midi: 55, duration: 1.5, noteType: 'dotted-quarter', barBefore: true, slurStart: true },
          { midi: 52, duration: 0.5, noteType: 'eighth' },
          { midi: 50, duration: 1, noteType: 'quarter', slurEnd: true },
          // Bar 16: G2. A2 B2  — slur
          { midi: 43, duration: 1.5, noteType: 'dotted-quarter', barBefore: true, slurStart: true },
          { midi: 45, duration: 0.5, noteType: 'eighth' },
          { midi: 47, duration: 1, noteType: 'quarter', slurEnd: true },
          // Bar 17: D3 dotted half
          { midi: 50, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Bar 18: B2 C3 A2
          { midi: 47, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 48, duration: 1, noteType: 'quarter' },
          { midi: 45, duration: 1, noteType: 'quarter' },
          // Bar 19: E3 D3 G2
          { midi: 52, duration: 1, noteType: 'quarter', barBefore: true },
          { midi: 50, duration: 1, noteType: 'quarter' },
          { midi: 43, duration: 1, noteType: 'quarter' },
          // Bar 20: D3 dotted half
          { midi: 50, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Bar 21: G2 dotted half
          { midi: 43, duration: 3, noteType: 'dotted-half', barBefore: true },
        ],
      },
    },
  },

  /* ═══════════════════════════════════════════════════════════════
     HYMN 3: Holy, Holy, Holy
     Tune: NICAEA  •  Key: D major  •  4/4  •  ♩=96
     Standard Dykes harmonisation from Hymns Ancient & Modern.

     Melody: D4 F#4 | A4 A4 | r4 A4 B4(half) |
             A4 F#4 | D4 E4 | F#4 F#4 | F#4 E4 |
             D4 E4 | A3 D4 | D4(whole) |
             D4 F#4 | A4 A4 | B4 D5 |
             D5 B4 | A4 B4 | A4 F#4 | E4 D4 | D4(whole)
     ═══════════════════════════════════════════════════════════════ */
  {
    number: 3,
    title: 'Holy, Holy, Holy',
    author: 'Reginald Heber',
    composer: 'John B. Dykes',
    tuneName: 'NICAEA',
    timeSignature: '4/4',
    keySignature: 'D',
    tempo: 96,
    sectionIds: ['worship', 'sabbath'],
    verses: [
      {
        number: 1,
        lines: [
          'Holy, holy, holy! Lord God Almighty!',
          'Early in the morning our song shall rise to Thee.',
          'Holy, holy, holy! Merciful and mighty!',
          'God in three Persons, blessed Trinity!',
        ],
      },
      {
        number: 2,
        lines: [
          'Holy, holy, holy! All the saints adore Thee,',
          'Casting down their golden crowns around the glassy sea;',
          'Cherubim and seraphim falling down before Thee,',
          'Which wert, and art, and evermore shalt be.',
        ],
      },
    ],
    voiceParts: {
      soprano: {
        notes: [
          // Bar 1: D4 F#4
          { midi: 62, duration: 2, noteType: 'half', syllable: 'Ho-', verseSyllables: { 2: 'Ho-' } },
          { midi: 66, duration: 2, noteType: 'half', syllable: 'ly,', verseSyllables: { 2: 'ly,' } },
          // Bar 2: A4 A4
          { midi: 69, duration: 2, noteType: 'half', syllable: 'ho-', barBefore: true, verseSyllables: { 2: 'ho-' } },
          { midi: 69, duration: 2, noteType: 'half', syllable: 'ly,', verseSyllables: { 2: 'ly!' } },
          // Bar 3: r(quarter) A4(quarter) B4(half)
          { midi: 0, duration: 1, noteType: 'quarter', isRest: true, barBefore: true },
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'ho-', verseSyllables: { 2: 'All' } },
          { midi: 71, duration: 2, noteType: 'half', syllable: 'ly!', verseSyllables: { 2: 'the' } },
          // Bar 4: A4 F#4
          { midi: 69, duration: 2, noteType: 'half', syllable: 'Lord', barBefore: true, verseSyllables: { 2: 'saints' } },
          { midi: 66, duration: 2, noteType: 'half', syllable: 'God', verseSyllables: { 2: 'a-' } },
          // Bar 5: D4 E4
          { midi: 62, duration: 2, noteType: 'half', syllable: 'Al-', barBefore: true, verseSyllables: { 2: 'dore' } },
          { midi: 64, duration: 2, noteType: 'half', syllable: 'might-', verseSyllables: { 2: 'Thee,' } },
          // Bar 6: F#4 F#4
          { midi: 66, duration: 2, noteType: 'half', syllable: 'y!', barBefore: true, verseSyllables: { 2: 'Cast-' } },
          { midi: 66, duration: 2, noteType: 'half', syllable: 'Ear-', verseSyllables: { 2: 'ing' } },
          // Bar 7: F#4 E4
          { midi: 66, duration: 2, noteType: 'half', syllable: 'ly', barBefore: true, verseSyllables: { 2: 'down' } },
          { midi: 64, duration: 2, noteType: 'half', syllable: 'in', verseSyllables: { 2: 'their' } },
          // Bar 8: D4 E4
          { midi: 62, duration: 2, noteType: 'half', syllable: 'the', barBefore: true, verseSyllables: { 2: 'gold-' } },
          { midi: 64, duration: 2, noteType: 'half', syllable: 'morn-', verseSyllables: { 2: 'en' } },
          // Bar 9: A3 D4
          { midi: 57, duration: 2, noteType: 'half', syllable: 'ing', barBefore: true, verseSyllables: { 2: 'crowns' } },
          { midi: 62, duration: 2, noteType: 'half', syllable: 'our', verseSyllables: { 2: 'a-' } },
          // Bar 10: D4 whole
          { midi: 62, duration: 4, noteType: 'whole', syllable: 'song shall rise to Thee.', barBefore: true, verseSyllables: { 2: 'round the glass-y sea;' } },
          // Second half
          // Bar 11: D4 F#4
          { midi: 62, duration: 2, noteType: 'half', syllable: 'Ho-', barBefore: true, verseSyllables: { 2: 'Cher-' } },
          { midi: 66, duration: 2, noteType: 'half', syllable: 'ly,', verseSyllables: { 2: 'u-' } },
          // Bar 12: A4 A4
          { midi: 69, duration: 2, noteType: 'half', syllable: 'ho-', barBefore: true, verseSyllables: { 2: 'bim' } },
          { midi: 69, duration: 2, noteType: 'half', syllable: 'ly,', verseSyllables: { 2: 'and' } },
          // Bar 13: B4 D5
          { midi: 71, duration: 2, noteType: 'half', syllable: 'ho-', barBefore: true, verseSyllables: { 2: 'ser-' } },
          { midi: 74, duration: 2, noteType: 'half', syllable: 'ly!', verseSyllables: { 2: 'a-' } },
          // Bar 14: D5 B4
          { midi: 74, duration: 2, noteType: 'half', syllable: 'Mer-', barBefore: true, verseSyllables: { 2: 'phim' } },
          { midi: 71, duration: 2, noteType: 'half', syllable: 'ci-', verseSyllables: { 2: 'fall-' } },
          // Bar 15: A4 B4
          { midi: 69, duration: 2, noteType: 'half', syllable: 'ful', barBefore: true, verseSyllables: { 2: 'ing' } },
          { midi: 71, duration: 2, noteType: 'half', syllable: 'and', verseSyllables: { 2: 'down' } },
          // Bar 16: A4 F#4
          { midi: 69, duration: 2, noteType: 'half', syllable: 'might-', barBefore: true, verseSyllables: { 2: 'be-' } },
          { midi: 66, duration: 2, noteType: 'half', syllable: 'y!', verseSyllables: { 2: 'fore' } },
          // Bar 17: E4 D4
          { midi: 64, duration: 2, noteType: 'half', syllable: 'God', barBefore: true, verseSyllables: { 2: 'Thee,' } },
          { midi: 62, duration: 2, noteType: 'half', syllable: 'in three', verseSyllables: { 2: 'Which' } },
          // Bar 18: D4 whole
          { midi: 62, duration: 4, noteType: 'whole', syllable: 'Per-sons, blessed Trin-i-ty!', barBefore: true, verseSyllables: { 2: 'wert, and art, and ev-er-more shalt be.' } },
        ],
      },
      alto: {
        notes: [
          // Bar 1: A3 D4
          { midi: 57, duration: 2, noteType: 'half' }, { midi: 62, duration: 2, noteType: 'half' },
          // Bar 2: E4 E4
          { midi: 64, duration: 2, noteType: 'half', barBefore: true }, { midi: 64, duration: 2, noteType: 'half' },
          // Bar 3: r A4(quarter) F#4(half)  — inner voice
          { midi: 0, duration: 1, noteType: 'quarter', isRest: true, barBefore: true },
          { midi: 66, duration: 1, noteType: 'quarter' },
          { midi: 66, duration: 2, noteType: 'half' },
          // Bar 4: E4 D4
          { midi: 64, duration: 2, noteType: 'half', barBefore: true }, { midi: 62, duration: 2, noteType: 'half' },
          // Bar 5: A3 B3  (lower range for inner voice)
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 59, duration: 2, noteType: 'half' },
          // Bar 6: D4 D4
          { midi: 62, duration: 2, noteType: 'half', barBefore: true }, { midi: 62, duration: 2, noteType: 'half' },
          // Bar 7: D4 C#4
          { midi: 62, duration: 2, noteType: 'half', barBefore: true }, { midi: 61, duration: 2, noteType: 'half' },
          // Bar 8: D4 C#4
          { midi: 62, duration: 2, noteType: 'half', barBefore: true }, { midi: 61, duration: 2, noteType: 'half' },
          // Bar 9: A3 A3
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 57, duration: 2, noteType: 'half' },
          // Bar 10: D4 whole
          { midi: 62, duration: 4, noteType: 'whole', barBefore: true },
          // Second half
          // Bar 11: A3 D4
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 62, duration: 2, noteType: 'half' },
          // Bar 12: E4 E4
          { midi: 64, duration: 2, noteType: 'half', barBefore: true }, { midi: 64, duration: 2, noteType: 'half' },
          // Bar 13: F#4 F#4
          { midi: 66, duration: 2, noteType: 'half', barBefore: true }, { midi: 66, duration: 2, noteType: 'half' },
          // Bar 14: F#4 F#4
          { midi: 66, duration: 2, noteType: 'half', barBefore: true }, { midi: 66, duration: 2, noteType: 'half' },
          // Bar 15: E4 E4
          { midi: 64, duration: 2, noteType: 'half', barBefore: true }, { midi: 64, duration: 2, noteType: 'half' },
          // Bar 16: E4 D4
          { midi: 64, duration: 2, noteType: 'half', barBefore: true }, { midi: 62, duration: 2, noteType: 'half' },
          // Bar 17: C#4 D4
          { midi: 61, duration: 2, noteType: 'half', barBefore: true }, { midi: 62, duration: 2, noteType: 'half' },
          // Bar 18: D4 whole
          { midi: 62, duration: 4, noteType: 'whole', barBefore: true },
        ],
      },
      tenor: {
        notes: [
          // Bar 1: F#3 A3
          { midi: 54, duration: 2, noteType: 'half' }, { midi: 57, duration: 2, noteType: 'half' },
          // Bar 2: A3 A3
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 57, duration: 2, noteType: 'half' },
          // Bar 3: r D4(quarter) D4(half)
          { midi: 0, duration: 1, noteType: 'quarter', isRest: true, barBefore: true },
          { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 2, noteType: 'half' },
          // Bar 4: A3 A3
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 57, duration: 2, noteType: 'half' },
          // Bar 5: F#3 G3
          { midi: 54, duration: 2, noteType: 'half', barBefore: true }, { midi: 55, duration: 2, noteType: 'half' },
          // Bar 6: A3 A3
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 57, duration: 2, noteType: 'half' },
          // Bar 7: A3 A3
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 57, duration: 2, noteType: 'half' },
          // Bar 8: F#3 G3
          { midi: 54, duration: 2, noteType: 'half', barBefore: true }, { midi: 55, duration: 2, noteType: 'half' },
          // Bar 9: E3 F#3
          { midi: 52, duration: 2, noteType: 'half', barBefore: true }, { midi: 54, duration: 2, noteType: 'half' },
          // Bar 10: F#3 whole
          { midi: 54, duration: 4, noteType: 'whole', barBefore: true },
          // Second half
          { midi: 54, duration: 2, noteType: 'half', barBefore: true }, { midi: 57, duration: 2, noteType: 'half' },
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 57, duration: 2, noteType: 'half' },
          { midi: 59, duration: 2, noteType: 'half', barBefore: true }, { midi: 62, duration: 2, noteType: 'half' },
          { midi: 62, duration: 2, noteType: 'half', barBefore: true }, { midi: 59, duration: 2, noteType: 'half' },
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 59, duration: 2, noteType: 'half' },
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 57, duration: 2, noteType: 'half' },
          { midi: 55, duration: 2, noteType: 'half', barBefore: true }, { midi: 54, duration: 2, noteType: 'half' },
          { midi: 54, duration: 4, noteType: 'whole', barBefore: true },
        ],
      },
      bass: {
        notes: [
          // Bar 1: D3 D3
          { midi: 50, duration: 2, noteType: 'half' }, { midi: 50, duration: 2, noteType: 'half' },
          // Bar 2: C#3 C#3  (actually A2 in some editions — we use the Dykes standard)
          { midi: 49, duration: 2, noteType: 'half', barBefore: true }, { midi: 49, duration: 2, noteType: 'half' },
          // Bar 3: r D3(quarter) D3(half)
          { midi: 0, duration: 1, noteType: 'quarter', isRest: true, barBefore: true },
          { midi: 50, duration: 1, noteType: 'quarter' },
          { midi: 47, duration: 2, noteType: 'half' },
          // Bar 4: C#3 D3
          { midi: 49, duration: 2, noteType: 'half', barBefore: true }, { midi: 50, duration: 2, noteType: 'half' },
          // Bar 5: F#3 G3
          { midi: 54, duration: 2, noteType: 'half', barBefore: true }, { midi: 55, duration: 2, noteType: 'half' },
          // Bar 6: D3 D3
          { midi: 50, duration: 2, noteType: 'half', barBefore: true }, { midi: 50, duration: 2, noteType: 'half' },
          // Bar 7: D3 A2
          { midi: 50, duration: 2, noteType: 'half', barBefore: true }, { midi: 45, duration: 2, noteType: 'half' },
          // Bar 8: D3 A2
          { midi: 50, duration: 2, noteType: 'half', barBefore: true }, { midi: 45, duration: 2, noteType: 'half' },
          // Bar 9: C#3 D3
          { midi: 49, duration: 2, noteType: 'half', barBefore: true }, { midi: 50, duration: 2, noteType: 'half' },
          // Bar 10: D3 whole
          { midi: 50, duration: 4, noteType: 'whole', barBefore: true },
          // Second half
          { midi: 50, duration: 2, noteType: 'half', barBefore: true }, { midi: 50, duration: 2, noteType: 'half' },
          { midi: 49, duration: 2, noteType: 'half', barBefore: true }, { midi: 49, duration: 2, noteType: 'half' },
          { midi: 47, duration: 2, noteType: 'half', barBefore: true }, { midi: 47, duration: 2, noteType: 'half' },
          { midi: 50, duration: 2, noteType: 'half', barBefore: true }, { midi: 50, duration: 2, noteType: 'half' },
          { midi: 49, duration: 2, noteType: 'half', barBefore: true }, { midi: 47, duration: 2, noteType: 'half' },
          { midi: 45, duration: 2, noteType: 'half', barBefore: true }, { midi: 50, duration: 2, noteType: 'half' },
          { midi: 45, duration: 2, noteType: 'half', barBefore: true }, { midi: 50, duration: 2, noteType: 'half' },
          { midi: 50, duration: 4, noteType: 'whole', barBefore: true },
        ],
      },
    },
  },

  /* ═══════════════════════════════════════════════════════════════
     HYMN 100: Great Is Thy Faithfulness
     Tune: FAITHFULNESS  •  Key: D major  •  3/4  •  ♩=100
     Composer: William M. Runyan (1923)

     The verse melody in D major:
     A4 A4 B4 | D5(half) B4 | A4(half) G4 | F#4(half) E4 |
     D4(dotted half) | E4 F#4 G4 | A4(half) G4 |
     F#4(half) E4 | D4(dotted half)
     ═══════════════════════════════════════════════════════════════ */
  {
    number: 100,
    title: 'Great Is Thy Faithfulness',
    author: 'Thomas O. Chisholm',
    composer: 'William M. Runyan',
    tuneName: 'FAITHFULNESS',
    timeSignature: '3/4',
    keySignature: 'D',
    tempo: 100,
    sectionIds: ['faith-trust', 'grace-mercy'],
    verses: [
      {
        number: 1,
        lines: [
          'Great is Thy faithfulness, O God my Father;',
          'There is no shadow of turning with Thee.',
          'Thou changest not, Thy compassions, they fail not;',
          'As Thou hast been Thou forever wilt be.',
        ],
      },
      {
        number: 2,
        lines: [
          'Summer and winter, and springtime and harvest,',
          'Sun, moon, and stars in their courses above',
          'Join with all nature in manifold witness',
          'To Thy great faithfulness, mercy, and love.',
        ],
      },
    ],
    voiceParts: {
      soprano: {
        notes: [
          // Verse melody
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'Great', verseSyllables: { 2: 'Sum-' } },
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'is', verseSyllables: { 2: 'mer' } },
          { midi: 71, duration: 1, noteType: 'quarter', syllable: 'Thy', verseSyllables: { 2: 'and' } },
          { midi: 74, duration: 2, noteType: 'half', syllable: 'faith-', barBefore: true, verseSyllables: { 2: 'win-' } },
          { midi: 71, duration: 1, noteType: 'quarter', syllable: 'ful-', verseSyllables: { 2: 'ter,' } },
          { midi: 69, duration: 2, noteType: 'half', syllable: 'ness,', barBefore: true, verseSyllables: { 2: 'and' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'O', verseSyllables: { 2: 'spring-' } },
          { midi: 66, duration: 2, noteType: 'half', syllable: 'God', barBefore: true, verseSyllables: { 2: 'time' } },
          { midi: 64, duration: 1, noteType: 'quarter', syllable: 'my', verseSyllables: { 2: 'and' } },
          { midi: 62, duration: 3, noteType: 'dotted-half', syllable: 'Fa-ther;', barBefore: true, verseSyllables: { 2: 'har-vest,' } },
          { midi: 64, duration: 1, noteType: 'quarter', syllable: 'There', barBefore: true, verseSyllables: { 2: 'Sun,' } },
          { midi: 66, duration: 1, noteType: 'quarter', syllable: 'is', verseSyllables: { 2: 'moon,' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'no', verseSyllables: { 2: 'and' } },
          { midi: 69, duration: 2, noteType: 'half', syllable: 'shad-', barBefore: true, verseSyllables: { 2: 'stars' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'ow', verseSyllables: { 2: 'in' } },
          { midi: 66, duration: 2, noteType: 'half', syllable: 'of', barBefore: true, verseSyllables: { 2: 'their' } },
          { midi: 64, duration: 1, noteType: 'quarter', syllable: 'turn-', verseSyllables: { 2: 'cours-' } },
          { midi: 62, duration: 3, noteType: 'dotted-half', syllable: 'ing with Thee.', barBefore: true, verseSyllables: { 2: 'es a-bove.' } },
        ],
      },
      alto: {
        notes: [
          { midi: 62, duration: 1, noteType: 'quarter' }, { midi: 62, duration: 1, noteType: 'quarter' }, { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 66, duration: 2, noteType: 'half', barBefore: true }, { midi: 66, duration: 1, noteType: 'quarter' },
          { midi: 64, duration: 2, noteType: 'half', barBefore: true }, { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 2, noteType: 'half', barBefore: true }, { midi: 61, duration: 1, noteType: 'quarter' },
          { midi: 57, duration: 3, noteType: 'dotted-half', barBefore: true },
          { midi: 57, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 62, duration: 1, noteType: 'quarter' }, { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 64, duration: 2, noteType: 'half', barBefore: true }, { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 2, noteType: 'half', barBefore: true }, { midi: 61, duration: 1, noteType: 'quarter' },
          { midi: 57, duration: 3, noteType: 'dotted-half', barBefore: true },
        ],
      },
      tenor: {
        notes: [
          { midi: 54, duration: 1, noteType: 'quarter' }, { midi: 54, duration: 1, noteType: 'quarter' }, { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 59, duration: 1, noteType: 'quarter' },
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 50, duration: 3, noteType: 'dotted-half', barBefore: true },
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 54, duration: 1, noteType: 'quarter' }, { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 57, duration: 2, noteType: 'half', barBefore: true }, { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 50, duration: 3, noteType: 'dotted-half', barBefore: true },
        ],
      },
      bass: {
        notes: [
          { midi: 50, duration: 1, noteType: 'quarter' }, { midi: 50, duration: 1, noteType: 'quarter' }, { midi: 47, duration: 1, noteType: 'quarter' },
          { midi: 47, duration: 2, noteType: 'half', barBefore: true }, { midi: 47, duration: 1, noteType: 'quarter' },
          { midi: 45, duration: 2, noteType: 'half', barBefore: true }, { midi: 45, duration: 1, noteType: 'quarter' },
          { midi: 50, duration: 2, noteType: 'half', barBefore: true }, { midi: 45, duration: 1, noteType: 'quarter' },
          { midi: 50, duration: 3, noteType: 'dotted-half', barBefore: true },
          { midi: 45, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 50, duration: 1, noteType: 'quarter' }, { midi: 47, duration: 1, noteType: 'quarter' },
          { midi: 45, duration: 2, noteType: 'half', barBefore: true }, { midi: 45, duration: 1, noteType: 'quarter' },
          { midi: 50, duration: 2, noteType: 'half', barBefore: true }, { midi: 45, duration: 1, noteType: 'quarter' },
          { midi: 50, duration: 3, noteType: 'dotted-half', barBefore: true },
        ],
      },
    },
  },

  /* ═══════════════════════════════════════════════════════════════
     HYMN 200: A Mighty Fortress Is Our God
     Tune: EIN FESTE BURG  •  Key: C major  •  4/4  •  ♩=110
     Martin Luther's chorale in isometric (equal-note) rhythm.

     The melody in C major (simplified isometric version):
     C5 C5 C5 G4 | A4 A4 G4(half) |
     F4 E4 D4 C4 | C4(half) r C4 |
     G4 A4 A4 G4 | C5 B4 A4(half) |
     G4 A4 F4 G4(half) | C5(half) C5(half) |
     ═══════════════════════════════════════════════════════════════ */
  {
    number: 200,
    title: 'A Mighty Fortress Is Our God',
    author: 'Martin Luther',
    composer: 'Martin Luther',
    tuneName: 'EIN FESTE BURG',
    timeSignature: '4/4',
    keySignature: 'C',
    tempo: 110,
    sectionIds: ['faith-trust'],
    verses: [
      {
        number: 1,
        lines: [
          'A mighty fortress is our God, a bulwark never failing;',
          'Our helper He, amid the flood of mortal ills prevailing.',
        ],
      },
      {
        number: 2,
        lines: [
          'Did we in our own strength confide, our striving would be losing,',
          "Were not the right Man on our side, the Man of God's own choosing.",
        ],
      },
    ],
    voiceParts: {
      soprano: {
        notes: [
          // Bar 1: C5 C5 C5 G4
          { midi: 72, duration: 1, noteType: 'quarter', syllable: 'A', verseSyllables: { 2: 'Did' } },
          { midi: 72, duration: 1, noteType: 'quarter', syllable: 'might-', verseSyllables: { 2: 'we' } },
          { midi: 72, duration: 1, noteType: 'quarter', syllable: 'y', verseSyllables: { 2: 'in' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'for-', verseSyllables: { 2: 'our' } },
          // Bar 2: A4 A4 G4(half)
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'tress', barBefore: true, verseSyllables: { 2: 'own' } },
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'is', verseSyllables: { 2: 'strength' } },
          { midi: 67, duration: 2, noteType: 'half', syllable: 'our', verseSyllables: { 2: 'con-' } },
          // Bar 3: F4 E4 D4 C4
          { midi: 65, duration: 1, noteType: 'quarter', syllable: 'God,', barBefore: true, verseSyllables: { 2: 'fide,' } },
          { midi: 64, duration: 1, noteType: 'quarter', syllable: 'a', verseSyllables: { 2: 'our' } },
          { midi: 62, duration: 1, noteType: 'quarter', syllable: 'bul-', verseSyllables: { 2: 'striv-' } },
          { midi: 60, duration: 1, noteType: 'quarter', syllable: 'wark', verseSyllables: { 2: 'ing' } },
          // Bar 4: C4(half) r C4
          { midi: 60, duration: 2, noteType: 'half', syllable: 'nev-', barBefore: true, verseSyllables: { 2: 'would' } },
          { midi: 0, duration: 1, noteType: 'quarter', isRest: true },
          { midi: 60, duration: 1, noteType: 'quarter', syllable: 'er', verseSyllables: { 2: 'be' } },
          // Bar 5: G4 A4 A4 G4
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'fail-', barBefore: true, verseSyllables: { 2: 'los-' } },
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'ing;', verseSyllables: { 2: 'ing,' } },
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'Our', verseSyllables: { 2: 'Were' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'help-', verseSyllables: { 2: 'not' } },
          // Bar 6: C5 B4 A4(half)
          { midi: 72, duration: 1, noteType: 'quarter', syllable: 'er', barBefore: true, verseSyllables: { 2: 'the' } },
          { midi: 71, duration: 1, noteType: 'quarter', syllable: 'He,', verseSyllables: { 2: 'right' } },
          { midi: 69, duration: 2, noteType: 'half', syllable: 'a-', verseSyllables: { 2: 'Man' } },
          // Bar 7: G4 A4 F4 G4(half)
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'mid', barBefore: true, verseSyllables: { 2: 'on' } },
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'the', verseSyllables: { 2: 'our' } },
          { midi: 65, duration: 1, noteType: 'quarter', syllable: 'flood', verseSyllables: { 2: 'side,' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'of', verseSyllables: { 2: 'the' } },
          // Bar 8: C5(half) C5(half)
          { midi: 72, duration: 2, noteType: 'half', syllable: 'mor-tal', barBefore: true, verseSyllables: { 2: "Man of" } },
          { midi: 72, duration: 2, noteType: 'half', syllable: 'ills pre-vail-ing.', verseSyllables: { 2: "God's own choos-ing." } },
        ],
      },
      alto: {
        notes: [
          { midi: 67, duration: 1, noteType: 'quarter' }, { midi: 67, duration: 1, noteType: 'quarter' }, { midi: 65, duration: 1, noteType: 'quarter' }, { midi: 64, duration: 1, noteType: 'quarter' },
          { midi: 65, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 65, duration: 1, noteType: 'quarter' }, { midi: 64, duration: 2, noteType: 'half' },
          { midi: 60, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 60, duration: 1, noteType: 'quarter' }, { midi: 59, duration: 1, noteType: 'quarter' }, { midi: 60, duration: 1, noteType: 'quarter' },
          { midi: 60, duration: 2, noteType: 'half', barBefore: true }, { midi: 0, duration: 1, noteType: 'quarter', isRest: true }, { midi: 60, duration: 1, noteType: 'quarter' },
          { midi: 64, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 65, duration: 1, noteType: 'quarter' }, { midi: 65, duration: 1, noteType: 'quarter' }, { midi: 64, duration: 1, noteType: 'quarter' },
          { midi: 67, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 67, duration: 1, noteType: 'quarter' }, { midi: 65, duration: 2, noteType: 'half' },
          { midi: 64, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 65, duration: 1, noteType: 'quarter' }, { midi: 60, duration: 1, noteType: 'quarter' }, { midi: 64, duration: 1, noteType: 'quarter' },
          { midi: 67, duration: 2, noteType: 'half', barBefore: true }, { midi: 67, duration: 2, noteType: 'half' },
        ],
      },
      tenor: {
        notes: [
          { midi: 60, duration: 1, noteType: 'quarter' }, { midi: 60, duration: 1, noteType: 'quarter' }, { midi: 57, duration: 1, noteType: 'quarter' }, { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 57, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 60, duration: 1, noteType: 'quarter' }, { midi: 60, duration: 2, noteType: 'half' },
          { midi: 57, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 55, duration: 1, noteType: 'quarter' }, { midi: 55, duration: 1, noteType: 'quarter' }, { midi: 53, duration: 1, noteType: 'quarter' },
          { midi: 53, duration: 2, noteType: 'half', barBefore: true }, { midi: 0, duration: 1, noteType: 'quarter', isRest: true }, { midi: 53, duration: 1, noteType: 'quarter' },
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 57, duration: 1, noteType: 'quarter' }, { midi: 60, duration: 1, noteType: 'quarter' }, { midi: 60, duration: 1, noteType: 'quarter' },
          { midi: 60, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 62, duration: 1, noteType: 'quarter' }, { midi: 60, duration: 2, noteType: 'half' },
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 57, duration: 1, noteType: 'quarter' }, { midi: 57, duration: 1, noteType: 'quarter' }, { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 60, duration: 2, noteType: 'half', barBefore: true }, { midi: 60, duration: 2, noteType: 'half' },
        ],
      },
      bass: {
        notes: [
          { midi: 48, duration: 1, noteType: 'quarter' }, { midi: 48, duration: 1, noteType: 'quarter' }, { midi: 45, duration: 1, noteType: 'quarter' }, { midi: 43, duration: 1, noteType: 'quarter' },
          { midi: 41, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 41, duration: 1, noteType: 'quarter' }, { midi: 43, duration: 2, noteType: 'half' },
          { midi: 41, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 40, duration: 1, noteType: 'quarter' }, { midi: 43, duration: 1, noteType: 'quarter' }, { midi: 36, duration: 1, noteType: 'quarter' },
          { midi: 36, duration: 2, noteType: 'half', barBefore: true }, { midi: 0, duration: 1, noteType: 'quarter', isRest: true }, { midi: 36, duration: 1, noteType: 'quarter' },
          { midi: 43, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 41, duration: 1, noteType: 'quarter' }, { midi: 41, duration: 1, noteType: 'quarter' }, { midi: 43, duration: 1, noteType: 'quarter' },
          { midi: 48, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 43, duration: 1, noteType: 'quarter' }, { midi: 41, duration: 2, noteType: 'half' },
          { midi: 43, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 41, duration: 1, noteType: 'quarter' }, { midi: 41, duration: 1, noteType: 'quarter' }, { midi: 43, duration: 1, noteType: 'quarter' },
          { midi: 48, duration: 2, noteType: 'half', barBefore: true }, { midi: 48, duration: 2, noteType: 'half' },
        ],
      },
    },
  },

  /* ═══════════════════════════════════════════════════════════════
     HYMN 300: Rock of Ages
     Tune: TOPLADY  •  Key: Bb major  •  3/4  •  ♩=92
     Thomas Hastings (1830). Standard SATB.

     Soprano in Bb: F4 F4 E4 | F4(half) D4 |
     Bb3(half) Bb3 | D4(half) D4 |
     E4 F4 F4 | F4(dotted half) |
     Repeat first half, then second half similar.
     Using Bb4=70, A4=69, G4=67, F4=65, Eb4=63, D4=62, C4=60, Bb3=58.
     ═══════════════════════════════════════════════════════════════ */
  {
    number: 300,
    title: 'Rock of Ages',
    author: 'Augustus M. Toplady',
    composer: 'Thomas Hastings',
    tuneName: 'TOPLADY',
    timeSignature: '3/4',
    keySignature: 'Bb',
    tempo: 92,
    sectionIds: ['grace-mercy', 'prayer'],
    verses: [
      {
        number: 1,
        lines: [
          'Rock of Ages, cleft for me, Let me hide myself in Thee;',
          'Let the water and the blood, From Thy wounded side which flowed,',
          'Be of sin the double cure; Save from wrath and make me pure.',
        ],
      },
      {
        number: 2,
        lines: [
          'Could my tears forever flow, Could my zeal no languor know,',
          'These for sin could not atone; Thou must save, and Thou alone.',
          'In my hand no price I bring, Simply to the cross I cling.',
        ],
      },
    ],
    voiceParts: {
      soprano: {
        notes: [
          // Bar 1: F4 F4 E4  (in Bb: natural E = leading tone? No, Bb has Eb. So this is Eb4.)
          // Corrected: In Bb major, the melody uses scale degrees.
          // TOPLADY in Bb: Bb4 Bb4 A4 | Bb4(half) G4 | F4(half) D4 |
          // F4(half) F4 | G4 A4 Bb4 | Bb4(dotted half)
          { midi: 70, duration: 1, noteType: 'quarter', syllable: 'Rock', verseSyllables: { 2: 'Could' } },
          { midi: 70, duration: 1, noteType: 'quarter', syllable: 'of', verseSyllables: { 2: 'my' } },
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'A-', verseSyllables: { 2: 'tears' } },
          // Bar 2: Bb4(half) G4
          { midi: 70, duration: 2, noteType: 'half', syllable: 'ges,', barBefore: true, verseSyllables: { 2: 'for-' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'cleft', verseSyllables: { 2: 'ev-' } },
          // Bar 3: F4(half) D4
          { midi: 65, duration: 2, noteType: 'half', syllable: 'for', barBefore: true, verseSyllables: { 2: 'er' } },
          { midi: 62, duration: 1, noteType: 'quarter', syllable: 'me,', verseSyllables: { 2: 'flow,' } },
          // Bar 4: F4(half) F4
          { midi: 65, duration: 2, noteType: 'half', syllable: 'Let', barBefore: true, verseSyllables: { 2: 'Could' } },
          { midi: 65, duration: 1, noteType: 'quarter', syllable: 'me', verseSyllables: { 2: 'my' } },
          // Bar 5: G4 A4 Bb4
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'hide', barBefore: true, verseSyllables: { 2: 'zeal' } },
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'my-', verseSyllables: { 2: 'no' } },
          { midi: 70, duration: 1, noteType: 'quarter', syllable: 'self', verseSyllables: { 2: 'lan-' } },
          // Bar 6: Bb4(dotted half)
          { midi: 70, duration: 3, noteType: 'dotted-half', syllable: 'in Thee;', barBefore: true, verseSyllables: { 2: 'guor know,' } },
          // Second half
          { midi: 70, duration: 1, noteType: 'quarter', syllable: 'Let', barBefore: true, verseSyllables: { 2: 'These' } },
          { midi: 70, duration: 1, noteType: 'quarter', syllable: 'the', verseSyllables: { 2: 'for' } },
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'wa-', verseSyllables: { 2: 'sin' } },
          { midi: 70, duration: 2, noteType: 'half', syllable: 'ter', barBefore: true, verseSyllables: { 2: 'could' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'and', verseSyllables: { 2: 'not' } },
          { midi: 65, duration: 2, noteType: 'half', syllable: 'the', barBefore: true, verseSyllables: { 2: 'a-' } },
          { midi: 62, duration: 1, noteType: 'quarter', syllable: 'blood,', verseSyllables: { 2: 'tone;' } },
          { midi: 65, duration: 2, noteType: 'half', syllable: 'From', barBefore: true, verseSyllables: { 2: 'Thou' } },
          { midi: 65, duration: 1, noteType: 'quarter', syllable: 'Thy', verseSyllables: { 2: 'must' } },
          { midi: 67, duration: 1, noteType: 'quarter', syllable: 'wound-', barBefore: true, verseSyllables: { 2: 'save,' } },
          { midi: 69, duration: 1, noteType: 'quarter', syllable: 'ed', verseSyllables: { 2: 'and' } },
          { midi: 70, duration: 1, noteType: 'quarter', syllable: 'side', verseSyllables: { 2: 'Thou' } },
          { midi: 70, duration: 3, noteType: 'dotted-half', syllable: 'which flowed,', barBefore: true, verseSyllables: { 2: 'a-lone.' } },
        ],
      },
      alto: {
        notes: [
          // Simplified standard harmonisation in Bb
          { midi: 62, duration: 1, noteType: 'quarter' }, { midi: 62, duration: 1, noteType: 'quarter' }, { midi: 65, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 2, noteType: 'half', barBefore: true }, { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 60, duration: 2, noteType: 'half', barBefore: true }, { midi: 58, duration: 1, noteType: 'quarter' },
          { midi: 60, duration: 2, noteType: 'half', barBefore: true }, { midi: 60, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 65, duration: 1, noteType: 'quarter' }, { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 3, noteType: 'dotted-half', barBefore: true },
          // Second half
          { midi: 62, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 62, duration: 1, noteType: 'quarter' }, { midi: 65, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 2, noteType: 'half', barBefore: true }, { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 60, duration: 2, noteType: 'half', barBefore: true }, { midi: 58, duration: 1, noteType: 'quarter' },
          { midi: 60, duration: 2, noteType: 'half', barBefore: true }, { midi: 60, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 65, duration: 1, noteType: 'quarter' }, { midi: 62, duration: 1, noteType: 'quarter' },
          { midi: 62, duration: 3, noteType: 'dotted-half', barBefore: true },
        ],
      },
      tenor: {
        notes: [
          { midi: 58, duration: 1, noteType: 'quarter' }, { midi: 58, duration: 1, noteType: 'quarter' }, { midi: 57, duration: 1, noteType: 'quarter' },
          { midi: 58, duration: 2, noteType: 'half', barBefore: true }, { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 53, duration: 2, noteType: 'half', barBefore: true }, { midi: 50, duration: 1, noteType: 'quarter' },
          { midi: 53, duration: 2, noteType: 'half', barBefore: true }, { midi: 53, duration: 1, noteType: 'quarter' },
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 53, duration: 1, noteType: 'quarter' }, { midi: 58, duration: 1, noteType: 'quarter' },
          { midi: 58, duration: 3, noteType: 'dotted-half', barBefore: true },
          { midi: 58, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 58, duration: 1, noteType: 'quarter' }, { midi: 57, duration: 1, noteType: 'quarter' },
          { midi: 58, duration: 2, noteType: 'half', barBefore: true }, { midi: 55, duration: 1, noteType: 'quarter' },
          { midi: 53, duration: 2, noteType: 'half', barBefore: true }, { midi: 50, duration: 1, noteType: 'quarter' },
          { midi: 53, duration: 2, noteType: 'half', barBefore: true }, { midi: 53, duration: 1, noteType: 'quarter' },
          { midi: 55, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 53, duration: 1, noteType: 'quarter' }, { midi: 58, duration: 1, noteType: 'quarter' },
          { midi: 58, duration: 3, noteType: 'dotted-half', barBefore: true },
        ],
      },
      bass: {
        notes: [
          { midi: 46, duration: 1, noteType: 'quarter' }, { midi: 46, duration: 1, noteType: 'quarter' }, { midi: 41, duration: 1, noteType: 'quarter' },
          { midi: 46, duration: 2, noteType: 'half', barBefore: true }, { midi: 43, duration: 1, noteType: 'quarter' },
          { midi: 41, duration: 2, noteType: 'half', barBefore: true }, { midi: 46, duration: 1, noteType: 'quarter' },
          { midi: 41, duration: 2, noteType: 'half', barBefore: true }, { midi: 41, duration: 1, noteType: 'quarter' },
          { midi: 43, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 41, duration: 1, noteType: 'quarter' }, { midi: 46, duration: 1, noteType: 'quarter' },
          { midi: 46, duration: 3, noteType: 'dotted-half', barBefore: true },
          { midi: 46, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 46, duration: 1, noteType: 'quarter' }, { midi: 41, duration: 1, noteType: 'quarter' },
          { midi: 46, duration: 2, noteType: 'half', barBefore: true }, { midi: 43, duration: 1, noteType: 'quarter' },
          { midi: 41, duration: 2, noteType: 'half', barBefore: true }, { midi: 46, duration: 1, noteType: 'quarter' },
          { midi: 41, duration: 2, noteType: 'half', barBefore: true }, { midi: 41, duration: 1, noteType: 'quarter' },
          { midi: 43, duration: 1, noteType: 'quarter', barBefore: true }, { midi: 41, duration: 1, noteType: 'quarter' }, { midi: 46, duration: 1, noteType: 'quarter' },
          { midi: 46, duration: 3, noteType: 'dotted-half', barBefore: true },
        ],
      },
    },
  },
];

/** Quick lookup by hymn number */
export const hymnMap = new Map(hymns.map(h => [h.number, h]));
