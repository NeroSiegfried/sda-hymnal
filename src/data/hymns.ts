import { Hymn } from '../types';

/**
 * Sample hymns with full SATB voice data.
 * 
 * MIDI note reference:
 *   C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67, A4 = 69, B4 = 71
 *   C5 = 72, D5 = 74, E5 = 76
 *   C3 = 48, D3 = 50, E3 = 52, F3 = 53, G3 = 55, A3 = 57, B3 = 59
 *   C2 = 36
 * 
 * In production, this would come from a database or JSON file bundle.
 * The voice part data here is simplified but demonstrates the
 * four-part harmony playback concept.
 */
export const hymns: Hymn[] = [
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
          'Praise to the Lord,',
          'the Almighty, the King of creation!',
          'O my soul, praise Him,',
          'for He is thy health and salvation!',
          'All ye who hear,',
          'now to His temple draw near;',
          'Join me in glad adoration!',
        ],
      },
      {
        number: 2,
        lines: [
          'Praise to the Lord,',
          'who o\'er all things so wondrously reigneth,',
          'Shelters thee under His wings,',
          'yea, so gently sustaineth!',
          'Hast thou not seen',
          'how thy desires e\'er have been',
          'Granted in what He ordaineth?',
        ],
      },
      {
        number: 3,
        lines: [
          'Praise to the Lord,',
          'who doth prosper thy work and defend thee;',
          'Surely His goodness',
          'and mercy here daily attend thee.',
          'Ponder anew',
          'what the Almighty can do,',
          'If with His love He befriend thee.',
        ],
      },
    ],
    voiceParts: {
      soprano: {
        notes: [
          // Simplified melody line for "Praise to the Lord, the Almighty"
          // Phrase 1: "Praise to the Lord"
          { midi: 67, duration: 1 },   // G4
          { midi: 72, duration: 1 },   // C5
          { midi: 71, duration: 1 },   // B4
          { midi: 69, duration: 1 },   // A4
          { midi: 67, duration: 2 },   // G4
          // Phrase 2: "the Almighty, the King of creation"
          { midi: 64, duration: 1 },   // E4
          { midi: 67, duration: 1 },   // G4
          { midi: 69, duration: 1 },   // A4
          { midi: 67, duration: 1 },   // G4
          { midi: 64, duration: 1 },   // E4
          { midi: 62, duration: 2 },   // D4
          // Phrase 3: "O my soul, praise Him"
          { midi: 67, duration: 1 },   // G4
          { midi: 72, duration: 1 },   // C5
          { midi: 71, duration: 1 },   // B4
          { midi: 69, duration: 1 },   // A4
          { midi: 67, duration: 2 },   // G4
          // Phrase 4: "for He is thy health and salvation"
          { midi: 64, duration: 1 },   // E4
          { midi: 67, duration: 1 },   // G4
          { midi: 69, duration: 1 },   // A4
          { midi: 67, duration: 1 },   // G4
          { midi: 64, duration: 1 },   // E4
          { midi: 62, duration: 2 },   // D4
          // Phrase 5: "All ye who hear"
          { midi: 74, duration: 1 },   // D5
          { midi: 74, duration: 1 },   // D5
          { midi: 74, duration: 1 },   // D5
          { midi: 76, duration: 2 },   // E5
          // Phrase 6: "now to His temple draw near"
          { midi: 74, duration: 1 },   // D5
          { midi: 72, duration: 1 },   // C5
          { midi: 71, duration: 1 },   // B4
          { midi: 69, duration: 1 },   // A4
          { midi: 71, duration: 2 },   // B4
          // Phrase 7: "Join me in glad adoration"
          { midi: 72, duration: 1 },   // C5
          { midi: 69, duration: 1 },   // A4
          { midi: 67, duration: 1 },   // G4
          { midi: 64, duration: 1 },   // E4
          { midi: 67, duration: 2 },   // G4 (final)
        ],
      },
      alto: {
        notes: [
          { midi: 62, duration: 1 },  // D4
          { midi: 67, duration: 1 },  // G4
          { midi: 67, duration: 1 },  // G4
          { midi: 65, duration: 1 },  // F4
          { midi: 62, duration: 2 },  // D4
          { midi: 60, duration: 1 },  // C4
          { midi: 62, duration: 1 },  // D4
          { midi: 64, duration: 1 },  // E4
          { midi: 62, duration: 1 },  // D4
          { midi: 60, duration: 1 },  // C4
          { midi: 59, duration: 2 },  // B3
          { midi: 62, duration: 1 },  // D4
          { midi: 67, duration: 1 },  // G4
          { midi: 67, duration: 1 },  // G4
          { midi: 65, duration: 1 },  // F4
          { midi: 62, duration: 2 },  // D4
          { midi: 60, duration: 1 },  // C4
          { midi: 62, duration: 1 },  // D4
          { midi: 64, duration: 1 },  // E4
          { midi: 62, duration: 1 },  // D4
          { midi: 60, duration: 1 },  // C4
          { midi: 59, duration: 2 },  // B3
          { midi: 67, duration: 1 },  // G4
          { midi: 67, duration: 1 },  // G4
          { midi: 67, duration: 1 },  // G4
          { midi: 72, duration: 2 },  // C5
          { midi: 67, duration: 1 },  // G4
          { midi: 67, duration: 1 },  // G4
          { midi: 67, duration: 1 },  // G4
          { midi: 65, duration: 1 },  // F4
          { midi: 67, duration: 2 },  // G4
          { midi: 67, duration: 1 },  // G4
          { midi: 65, duration: 1 },  // F4
          { midi: 62, duration: 1 },  // D4
          { midi: 60, duration: 1 },  // C4
          { midi: 62, duration: 2 },  // D4
        ],
      },
      tenor: {
        notes: [
          { midi: 55, duration: 1 },  // G3
          { midi: 60, duration: 1 },  // C4
          { midi: 62, duration: 1 },  // D4
          { midi: 60, duration: 1 },  // C4
          { midi: 55, duration: 2 },  // G3
          { midi: 52, duration: 1 },  // E3
          { midi: 55, duration: 1 },  // G3
          { midi: 57, duration: 1 },  // A3
          { midi: 55, duration: 1 },  // G3
          { midi: 52, duration: 1 },  // E3
          { midi: 50, duration: 2 },  // D3
          { midi: 55, duration: 1 },  // G3
          { midi: 60, duration: 1 },  // C4
          { midi: 62, duration: 1 },  // D4
          { midi: 60, duration: 1 },  // C4
          { midi: 55, duration: 2 },  // G3
          { midi: 52, duration: 1 },  // E3
          { midi: 55, duration: 1 },  // G3
          { midi: 57, duration: 1 },  // A3
          { midi: 55, duration: 1 },  // G3
          { midi: 52, duration: 1 },  // E3
          { midi: 50, duration: 2 },  // D3
          { midi: 62, duration: 1 },  // D4
          { midi: 62, duration: 1 },  // D4
          { midi: 62, duration: 1 },  // D4
          { midi: 64, duration: 2 },  // E4
          { midi: 62, duration: 1 },  // D4
          { midi: 60, duration: 1 },  // C4
          { midi: 62, duration: 1 },  // D4
          { midi: 57, duration: 1 },  // A3
          { midi: 59, duration: 2 },  // B3
          { midi: 60, duration: 1 },  // C4
          { midi: 57, duration: 1 },  // A3
          { midi: 55, duration: 1 },  // G3
          { midi: 52, duration: 1 },  // E3
          { midi: 55, duration: 2 },  // G3
        ],
      },
      bass: {
        notes: [
          { midi: 43, duration: 1 },  // G2
          { midi: 48, duration: 1 },  // C3
          { midi: 47, duration: 1 },  // B2
          { midi: 45, duration: 1 },  // A2
          { midi: 43, duration: 2 },  // G2
          { midi: 40, duration: 1 },  // E2
          { midi: 43, duration: 1 },  // G2
          { midi: 45, duration: 1 },  // A2
          { midi: 43, duration: 1 },  // G2
          { midi: 40, duration: 1 },  // E2
          { midi: 38, duration: 2 },  // D2
          { midi: 43, duration: 1 },  // G2
          { midi: 48, duration: 1 },  // C3
          { midi: 47, duration: 1 },  // B2
          { midi: 45, duration: 1 },  // A2
          { midi: 43, duration: 2 },  // G2
          { midi: 40, duration: 1 },  // E2
          { midi: 43, duration: 1 },  // G2
          { midi: 45, duration: 1 },  // A2
          { midi: 43, duration: 1 },  // G2
          { midi: 40, duration: 1 },  // E2
          { midi: 38, duration: 2 },  // D2
          { midi: 50, duration: 1 },  // D3
          { midi: 50, duration: 1 },  // D3
          { midi: 50, duration: 1 },  // D3
          { midi: 52, duration: 2 },  // E3
          { midi: 50, duration: 1 },  // D3
          { midi: 48, duration: 1 },  // C3
          { midi: 47, duration: 1 },  // B2
          { midi: 45, duration: 1 },  // A2
          { midi: 43, duration: 2 },  // G2
          { midi: 48, duration: 1 },  // C3
          { midi: 45, duration: 1 },  // A2
          { midi: 43, duration: 1 },  // G2
          { midi: 36, duration: 1 },  // C2
          { midi: 43, duration: 2 },  // G2
        ],
      },
    },
  },
  {
    number: 2,
    title: 'All Creatures of Our God and King',
    author: 'St. Francis of Assisi',
    composer: 'Geistliche Kirchengesäng',
    tuneName: 'LASST UNS ERFREUEN',
    timeSignature: '4/4',
    keySignature: 'D',
    tempo: 120,
    sectionIds: ['worship'],
    verses: [
      {
        number: 1,
        lines: [
          'All creatures of our God and King,',
          'Lift up your voice and with us sing,',
          'Alleluia! Alleluia!',
          'Thou burning sun with golden beam,',
          'Thou silver moon with softer gleam!',
          'O praise Him! O praise Him!',
          'Alleluia! Alleluia! Alleluia!',
        ],
      },
      {
        number: 2,
        lines: [
          'Thou rushing wind that art so strong,',
          'Ye clouds that sail in Heaven along,',
          'O praise Him! Alleluia!',
          'Thou rising morn, in praise rejoice,',
          'Ye lights of evening, find a voice!',
          'O praise Him! O praise Him!',
          'Alleluia! Alleluia! Alleluia!',
        ],
      },
    ],
    voiceParts: {
      soprano: {
        notes: [
          { midi: 62, duration: 1 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 64, duration: 1 }, // E4
          { midi: 66, duration: 2 }, // F#4
          { midi: 66, duration: 1 }, // F#4
          { midi: 67, duration: 1 }, // G4
          { midi: 69, duration: 2 }, // A4
          { midi: 69, duration: 1 }, // A4
          { midi: 69, duration: 1 }, // A4
          { midi: 71, duration: 1 }, // B4
          { midi: 69, duration: 1 }, // A4
          { midi: 67, duration: 2 }, // G4
          { midi: 66, duration: 1 }, // F#4
          { midi: 64, duration: 1 }, // E4
          { midi: 62, duration: 2 }, // D4
          { midi: 69, duration: 2 }, // A4
          { midi: 67, duration: 2 }, // G4
          { midi: 66, duration: 1 }, // F#4
          { midi: 64, duration: 1 }, // E4
          { midi: 62, duration: 2 }, // D4
          { midi: 69, duration: 2 }, // A4
          { midi: 67, duration: 2 }, // G4
          { midi: 66, duration: 1 }, // F#4
          { midi: 64, duration: 1 }, // E4
          { midi: 62, duration: 2 }, // D4
          { midi: 74, duration: 2 }, // D5
          { midi: 74, duration: 2 }, // D5
          { midi: 74, duration: 2 }, // D5
          { midi: 74, duration: 4 }, // D5 (held)
        ],
      },
      alto: {
        notes: [
          { midi: 57, duration: 1 }, // A3
          { midi: 57, duration: 1 }, // A3
          { midi: 57, duration: 1 }, // A3
          { midi: 59, duration: 1 }, // B3
          { midi: 62, duration: 2 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 64, duration: 2 }, // E4
          { midi: 64, duration: 1 }, // E4
          { midi: 64, duration: 1 }, // E4
          { midi: 66, duration: 1 }, // F#4
          { midi: 64, duration: 1 }, // E4
          { midi: 62, duration: 2 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 59, duration: 1 }, // B3
          { midi: 57, duration: 2 }, // A3
          { midi: 64, duration: 2 }, // E4
          { midi: 62, duration: 2 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 59, duration: 1 }, // B3
          { midi: 57, duration: 2 }, // A3
          { midi: 64, duration: 2 }, // E4
          { midi: 62, duration: 2 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 59, duration: 1 }, // B3
          { midi: 57, duration: 2 }, // A3
          { midi: 69, duration: 2 }, // A4
          { midi: 69, duration: 2 }, // A4
          { midi: 66, duration: 2 }, // F#4
          { midi: 66, duration: 4 }, // F#4
        ],
      },
      tenor: {
        notes: [
          { midi: 50, duration: 1 }, // D3
          { midi: 50, duration: 1 }, // D3
          { midi: 50, duration: 1 }, // D3
          { midi: 52, duration: 1 }, // E3
          { midi: 54, duration: 2 }, // F#3
          { midi: 54, duration: 1 }, // F#3
          { midi: 55, duration: 1 }, // G3
          { midi: 57, duration: 2 }, // A3
          { midi: 57, duration: 1 }, // A3
          { midi: 57, duration: 1 }, // A3
          { midi: 54, duration: 1 }, // F#3
          { midi: 57, duration: 1 }, // A3
          { midi: 55, duration: 2 }, // G3
          { midi: 54, duration: 1 }, // F#3
          { midi: 52, duration: 1 }, // E3
          { midi: 50, duration: 2 }, // D3
          { midi: 57, duration: 2 }, // A3
          { midi: 55, duration: 2 }, // G3
          { midi: 54, duration: 1 }, // F#3
          { midi: 52, duration: 1 }, // E3
          { midi: 50, duration: 2 }, // D3
          { midi: 57, duration: 2 }, // A3
          { midi: 55, duration: 2 }, // G3
          { midi: 54, duration: 1 }, // F#3
          { midi: 52, duration: 1 }, // E3
          { midi: 50, duration: 2 }, // D3
          { midi: 62, duration: 2 }, // D4
          { midi: 62, duration: 2 }, // D4
          { midi: 57, duration: 2 }, // A3
          { midi: 57, duration: 4 }, // A3
        ],
      },
      bass: {
        notes: [
          { midi: 38, duration: 1 }, // D2
          { midi: 38, duration: 1 }, // D2
          { midi: 38, duration: 1 }, // D2
          { midi: 40, duration: 1 }, // E2
          { midi: 42, duration: 2 }, // F#2
          { midi: 42, duration: 1 }, // F#2
          { midi: 43, duration: 1 }, // G2
          { midi: 45, duration: 2 }, // A2
          { midi: 45, duration: 1 }, // A2
          { midi: 45, duration: 1 }, // A2
          { midi: 42, duration: 1 }, // F#2
          { midi: 45, duration: 1 }, // A2
          { midi: 43, duration: 2 }, // G2
          { midi: 38, duration: 1 }, // D2
          { midi: 40, duration: 1 }, // E2
          { midi: 38, duration: 2 }, // D2
          { midi: 45, duration: 2 }, // A2
          { midi: 43, duration: 2 }, // G2
          { midi: 38, duration: 1 }, // D2
          { midi: 40, duration: 1 }, // E2
          { midi: 38, duration: 2 }, // D2
          { midi: 45, duration: 2 }, // A2
          { midi: 43, duration: 2 }, // G2
          { midi: 38, duration: 1 }, // D2
          { midi: 40, duration: 1 }, // E2
          { midi: 38, duration: 2 }, // D2
          { midi: 50, duration: 2 }, // D3
          { midi: 50, duration: 2 }, // D3
          { midi: 38, duration: 2 }, // D2
          { midi: 38, duration: 4 }, // D2
        ],
      },
    },
  },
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
          'Holy, holy, holy!',
          'Lord God Almighty!',
          'Early in the morning',
          'our song shall rise to Thee.',
          'Holy, holy, holy!',
          'Merciful and mighty!',
          'God in three Persons,',
          'blessed Trinity!',
        ],
      },
      {
        number: 2,
        lines: [
          'Holy, holy, holy!',
          'All the saints adore Thee,',
          'Casting down their golden crowns',
          'around the glassy sea;',
          'Cherubim and seraphim',
          'falling down before Thee,',
          'Which wert, and art,',
          'and evermore shalt be.',
        ],
      },
      {
        number: 3,
        lines: [
          'Holy, holy, holy!',
          'Though the darkness hide Thee,',
          'Though the eye of sinful man',
          'Thy glory may not see,',
          'Only Thou art holy;',
          'there is none beside Thee',
          'Perfect in pow\'r,',
          'in love, and purity.',
        ],
      },
      {
        number: 4,
        lines: [
          'Holy, holy, holy!',
          'Lord God Almighty!',
          'All Thy works shall praise Thy name,',
          'in earth and sky and sea.',
          'Holy, holy, holy!',
          'Merciful and mighty!',
          'God in three Persons,',
          'blessed Trinity!',
        ],
      },
    ],
    voiceParts: {
      soprano: {
        notes: [
          // "Holy, holy, holy! Lord God Almighty!"
          { midi: 62, duration: 2 }, // D4
          { midi: 66, duration: 2 }, // F#4
          { midi: 69, duration: 2 }, // A4
          { midi: 69, duration: 2 }, // A4
          { midi: 0, duration: 1, isRest: true },
          { midi: 69, duration: 1 }, // A4
          { midi: 71, duration: 2 }, // B4
          { midi: 69, duration: 2 }, // A4
          { midi: 66, duration: 2 }, // F#4
          { midi: 62, duration: 2 }, // D4
          // "Early in the morning our song shall rise to Thee"
          { midi: 64, duration: 2 }, // E4
          { midi: 66, duration: 2 }, // F#4
          { midi: 66, duration: 2 }, // F#4
          { midi: 66, duration: 2 }, // F#4
          { midi: 64, duration: 2 }, // E4
          { midi: 62, duration: 2 }, // D4
          { midi: 64, duration: 2 }, // E4
          { midi: 57, duration: 2 }, // A3
          { midi: 62, duration: 4 }, // D4
          // "Holy, holy, holy! Merciful and mighty!"
          { midi: 62, duration: 2 }, // D4
          { midi: 66, duration: 2 }, // F#4
          { midi: 69, duration: 2 }, // A4
          { midi: 69, duration: 2 }, // A4
          { midi: 71, duration: 2 }, // B4
          { midi: 74, duration: 2 }, // D5
          { midi: 74, duration: 2 }, // D5
          { midi: 71, duration: 2 }, // B4
          // "God in three Persons, blessed Trinity!"
          { midi: 69, duration: 2 }, // A4
          { midi: 71, duration: 2 }, // B4
          { midi: 69, duration: 2 }, // A4
          { midi: 66, duration: 2 }, // F#4
          { midi: 64, duration: 2 }, // E4
          { midi: 62, duration: 4 }, // D4
        ],
      },
      alto: {
        notes: [
          { midi: 57, duration: 2 }, // A3
          { midi: 62, duration: 2 }, // D4
          { midi: 64, duration: 2 }, // E4
          { midi: 64, duration: 2 }, // E4
          { midi: 0, duration: 1, isRest: true },
          { midi: 66, duration: 1 }, // F#4
          { midi: 66, duration: 2 }, // F#4
          { midi: 64, duration: 2 }, // E4
          { midi: 62, duration: 2 }, // D4
          { midi: 57, duration: 2 }, // A3
          { midi: 59, duration: 2 }, // B3
          { midi: 62, duration: 2 }, // D4
          { midi: 62, duration: 2 }, // D4
          { midi: 62, duration: 2 }, // D4
          { midi: 59, duration: 2 }, // B3
          { midi: 57, duration: 2 }, // A3
          { midi: 59, duration: 2 }, // B3
          { midi: 54, duration: 2 }, // F#3
          { midi: 57, duration: 4 }, // A3
          { midi: 57, duration: 2 }, // A3
          { midi: 62, duration: 2 }, // D4
          { midi: 64, duration: 2 }, // E4
          { midi: 64, duration: 2 }, // E4
          { midi: 66, duration: 2 }, // F#4
          { midi: 66, duration: 2 }, // F#4
          { midi: 66, duration: 2 }, // F#4
          { midi: 66, duration: 2 }, // F#4
          { midi: 66, duration: 2 }, // F#4
          { midi: 66, duration: 2 }, // F#4
          { midi: 64, duration: 2 }, // E4
          { midi: 62, duration: 2 }, // D4
          { midi: 59, duration: 2 }, // B3
          { midi: 57, duration: 4 }, // A3
        ],
      },
      tenor: {
        notes: [
          { midi: 50, duration: 2 }, // D3
          { midi: 54, duration: 2 }, // F#3
          { midi: 57, duration: 2 }, // A3
          { midi: 57, duration: 2 }, // A3
          { midi: 0, duration: 1, isRest: true },
          { midi: 57, duration: 1 }, // A3
          { midi: 59, duration: 2 }, // B3
          { midi: 57, duration: 2 }, // A3
          { midi: 54, duration: 2 }, // F#3
          { midi: 50, duration: 2 }, // D3
          { midi: 52, duration: 2 }, // E3
          { midi: 54, duration: 2 }, // F#3
          { midi: 54, duration: 2 }, // F#3
          { midi: 54, duration: 2 }, // F#3
          { midi: 52, duration: 2 }, // E3
          { midi: 50, duration: 2 }, // D3
          { midi: 50, duration: 2 }, // D3
          { midi: 49, duration: 2 }, // C#3
          { midi: 50, duration: 4 }, // D3
          { midi: 50, duration: 2 }, // D3
          { midi: 54, duration: 2 }, // F#3
          { midi: 57, duration: 2 }, // A3
          { midi: 57, duration: 2 }, // A3
          { midi: 59, duration: 2 }, // B3
          { midi: 62, duration: 2 }, // D4
          { midi: 59, duration: 2 }, // B3
          { midi: 59, duration: 2 }, // B3
          { midi: 57, duration: 2 }, // A3
          { midi: 59, duration: 2 }, // B3
          { midi: 57, duration: 2 }, // A3
          { midi: 54, duration: 2 }, // F#3
          { midi: 52, duration: 2 }, // E3
          { midi: 50, duration: 4 }, // D3
        ],
      },
      bass: {
        notes: [
          { midi: 38, duration: 2 }, // D2
          { midi: 38, duration: 2 }, // D2
          { midi: 45, duration: 2 }, // A2
          { midi: 45, duration: 2 }, // A2
          { midi: 0, duration: 1, isRest: true },
          { midi: 42, duration: 1 }, // F#2
          { midi: 38, duration: 2 }, // D2
          { midi: 45, duration: 2 }, // A2
          { midi: 38, duration: 2 }, // D2
          { midi: 42, duration: 2 }, // F#2
          { midi: 40, duration: 2 }, // E2
          { midi: 38, duration: 2 }, // D2
          { midi: 38, duration: 2 }, // D2
          { midi: 38, duration: 2 }, // D2
          { midi: 40, duration: 2 }, // E2
          { midi: 42, duration: 2 }, // F#2
          { midi: 45, duration: 2 }, // A2
          { midi: 45, duration: 2 }, // A2
          { midi: 38, duration: 4 }, // D2
          { midi: 38, duration: 2 }, // D2
          { midi: 38, duration: 2 }, // D2
          { midi: 45, duration: 2 }, // A2
          { midi: 45, duration: 2 }, // A2
          { midi: 38, duration: 2 }, // D2
          { midi: 38, duration: 2 }, // D2
          { midi: 42, duration: 2 }, // F#2
          { midi: 47, duration: 2 }, // B2
          { midi: 42, duration: 2 }, // F#2
          { midi: 38, duration: 2 }, // D2
          { midi: 45, duration: 2 }, // A2
          { midi: 38, duration: 2 }, // D2
          { midi: 45, duration: 2 }, // A2
          { midi: 38, duration: 4 }, // D2
        ],
      },
    },
  },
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
          'Great is Thy faithfulness,',
          'O God my Father;',
          'There is no shadow',
          'of turning with Thee.',
          'Thou changest not,',
          'Thy compassions, they fail not;',
          'As Thou hast been',
          'Thou forever wilt be.',
        ],
      },
      {
        number: 2,
        lines: [
          'Summer and winter,',
          'and springtime and harvest,',
          'Sun, moon, and stars',
          'in their courses above',
          'Join with all nature',
          'in manifold witness',
          'To Thy great faithfulness,',
          'mercy, and love.',
        ],
      },
      {
        number: 3,
        lines: [
          'Pardon for sin',
          'and a peace that endureth,',
          'Thine own dear presence',
          'to cheer and to guide,',
          'Strength for today',
          'and bright hope for tomorrow—',
          'Blessings all mine,',
          'with ten thousand beside!',
        ],
      },
    ],
    voiceParts: {
      soprano: {
        notes: [
          { midi: 69, duration: 1 }, // A4
          { midi: 69, duration: 1 }, // A4
          { midi: 71, duration: 1 }, // B4
          { midi: 74, duration: 2 }, // D5
          { midi: 71, duration: 1 }, // B4
          { midi: 69, duration: 2 }, // A4
          { midi: 67, duration: 1 }, // G4
          { midi: 66, duration: 2 }, // F#4
          { midi: 64, duration: 1 }, // E4
          { midi: 62, duration: 3 }, // D4
          { midi: 64, duration: 1 }, // E4
          { midi: 66, duration: 1 }, // F#4
          { midi: 67, duration: 1 }, // G4
          { midi: 69, duration: 2 }, // A4
          { midi: 67, duration: 1 }, // G4
          { midi: 66, duration: 2 }, // F#4
          { midi: 64, duration: 1 }, // E4
          { midi: 62, duration: 3 }, // D4
          // Chorus: "Great is Thy faithfulness..."
          { midi: 69, duration: 2 }, // A4
          { midi: 69, duration: 1 }, // A4
          { midi: 74, duration: 2 }, // D5
          { midi: 74, duration: 1 }, // D5
          { midi: 76, duration: 2 }, // E5
          { midi: 74, duration: 1 }, // D5
          { midi: 71, duration: 3 }, // B4
          { midi: 69, duration: 2 }, // A4
          { midi: 67, duration: 1 }, // G4
          { midi: 66, duration: 2 }, // F#4
          { midi: 64, duration: 1 }, // E4
          { midi: 62, duration: 3 }, // D4
        ],
      },
      alto: {
        notes: [
          { midi: 62, duration: 1 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 66, duration: 2 }, // F#4
          { midi: 66, duration: 1 }, // F#4
          { midi: 64, duration: 2 }, // E4
          { midi: 62, duration: 1 }, // D4
          { midi: 62, duration: 2 }, // D4
          { midi: 59, duration: 1 }, // B3
          { midi: 57, duration: 3 }, // A3
          { midi: 59, duration: 1 }, // B3
          { midi: 62, duration: 1 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 64, duration: 2 }, // E4
          { midi: 62, duration: 1 }, // D4
          { midi: 62, duration: 2 }, // D4
          { midi: 59, duration: 1 }, // B3
          { midi: 57, duration: 3 }, // A3
          { midi: 62, duration: 2 }, // D4
          { midi: 64, duration: 1 }, // E4
          { midi: 66, duration: 2 }, // F#4
          { midi: 66, duration: 1 }, // F#4
          { midi: 67, duration: 2 }, // G4
          { midi: 66, duration: 1 }, // F#4
          { midi: 66, duration: 3 }, // F#4
          { midi: 64, duration: 2 }, // E4
          { midi: 62, duration: 1 }, // D4
          { midi: 62, duration: 2 }, // D4
          { midi: 59, duration: 1 }, // B3
          { midi: 57, duration: 3 }, // A3
        ],
      },
      tenor: {
        notes: [
          { midi: 54, duration: 1 }, // F#3
          { midi: 54, duration: 1 }, // F#3
          { midi: 55, duration: 1 }, // G3
          { midi: 57, duration: 2 }, // A3
          { midi: 59, duration: 1 }, // B3
          { midi: 57, duration: 2 }, // A3
          { midi: 55, duration: 1 }, // G3
          { midi: 54, duration: 2 }, // F#3
          { midi: 52, duration: 1 }, // E3
          { midi: 50, duration: 3 }, // D3
          { midi: 52, duration: 1 }, // E3
          { midi: 54, duration: 1 }, // F#3
          { midi: 55, duration: 1 }, // G3
          { midi: 57, duration: 2 }, // A3
          { midi: 55, duration: 1 }, // G3
          { midi: 54, duration: 2 }, // F#3
          { midi: 52, duration: 1 }, // E3
          { midi: 50, duration: 3 }, // D3
          { midi: 57, duration: 2 }, // A3
          { midi: 57, duration: 1 }, // A3
          { midi: 57, duration: 2 }, // A3
          { midi: 59, duration: 1 }, // B3
          { midi: 60, duration: 2 }, // C4
          { midi: 59, duration: 1 }, // B3
          { midi: 59, duration: 3 }, // B3
          { midi: 57, duration: 2 }, // A3
          { midi: 55, duration: 1 }, // G3
          { midi: 54, duration: 2 }, // F#3
          { midi: 52, duration: 1 }, // E3
          { midi: 50, duration: 3 }, // D3
        ],
      },
      bass: {
        notes: [
          { midi: 38, duration: 1 }, // D2
          { midi: 38, duration: 1 }, // D2
          { midi: 43, duration: 1 }, // G2
          { midi: 42, duration: 2 }, // F#2
          { midi: 43, duration: 1 }, // G2
          { midi: 45, duration: 2 }, // A2
          { midi: 45, duration: 1 }, // A2
          { midi: 38, duration: 2 }, // D2
          { midi: 40, duration: 1 }, // E2
          { midi: 38, duration: 3 }, // D2
          { midi: 40, duration: 1 }, // E2
          { midi: 38, duration: 1 }, // D2
          { midi: 43, duration: 1 }, // G2
          { midi: 45, duration: 2 }, // A2
          { midi: 45, duration: 1 }, // A2
          { midi: 38, duration: 2 }, // D2
          { midi: 40, duration: 1 }, // E2
          { midi: 38, duration: 3 }, // D2
          { midi: 42, duration: 2 }, // F#2
          { midi: 45, duration: 1 }, // A2
          { midi: 38, duration: 2 }, // D2
          { midi: 42, duration: 1 }, // F#2
          { midi: 40, duration: 2 }, // E2
          { midi: 42, duration: 1 }, // F#2
          { midi: 47, duration: 3 }, // B2
          { midi: 45, duration: 2 }, // A2
          { midi: 45, duration: 1 }, // A2
          { midi: 38, duration: 2 }, // D2
          { midi: 40, duration: 1 }, // E2
          { midi: 38, duration: 3 }, // D2
        ],
      },
    },
  },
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
          'A mighty fortress is our God,',
          'a bulwark never failing;',
          'Our helper He, amid the flood',
          'of mortal ills prevailing.',
          'For still our ancient foe',
          'doth seek to work us woe;',
          'His craft and pow\'r are great,',
          'and armed with cruel hate,',
          'On earth is not his equal.',
        ],
      },
      {
        number: 2,
        lines: [
          'Did we in our own strength confide,',
          'our striving would be losing,',
          'Were not the right Man on our side,',
          'the Man of God\'s own choosing.',
          'Dost ask who that may be?',
          'Christ Jesus, it is He;',
          'Lord Sabaoth, His name,',
          'from age to age the same,',
          'And He must win the battle.',
        ],
      },
    ],
    voiceParts: {
      soprano: {
        notes: [
          { midi: 72, duration: 1 }, // C5
          { midi: 72, duration: 1 }, // C5
          { midi: 72, duration: 1 }, // C5
          { midi: 67, duration: 1 }, // G4
          { midi: 69, duration: 1 }, // A4
          { midi: 69, duration: 1 }, // A4
          { midi: 67, duration: 2 }, // G4
          { midi: 65, duration: 1 }, // F4
          { midi: 64, duration: 1 }, // E4
          { midi: 62, duration: 1 }, // D4
          { midi: 60, duration: 2 }, // C4
          { midi: 0, duration: 1, isRest: true },
          { midi: 60, duration: 1 }, // C4
          { midi: 67, duration: 1 }, // G4
          { midi: 69, duration: 1 }, // A4
          { midi: 69, duration: 1 }, // A4
          { midi: 67, duration: 1 }, // G4
          { midi: 72, duration: 1 }, // C5
          { midi: 71, duration: 1 }, // B4
          { midi: 69, duration: 2 }, // A4
          { midi: 67, duration: 1 }, // G4
          { midi: 69, duration: 1 }, // A4
          { midi: 65, duration: 1 }, // F4
          { midi: 67, duration: 2 }, // G4
          { midi: 72, duration: 2 }, // C5 (final)
        ],
      },
      alto: {
        notes: [
          { midi: 67, duration: 1 }, // G4
          { midi: 67, duration: 1 }, // G4
          { midi: 65, duration: 1 }, // F4
          { midi: 64, duration: 1 }, // E4
          { midi: 65, duration: 1 }, // F4
          { midi: 65, duration: 1 }, // F4
          { midi: 64, duration: 2 }, // E4
          { midi: 60, duration: 1 }, // C4
          { midi: 60, duration: 1 }, // C4
          { midi: 59, duration: 1 }, // B3
          { midi: 60, duration: 2 }, // C4
          { midi: 0, duration: 1, isRest: true },
          { midi: 60, duration: 1 }, // C4
          { midi: 64, duration: 1 }, // E4
          { midi: 65, duration: 1 }, // F4
          { midi: 65, duration: 1 }, // F4
          { midi: 64, duration: 1 }, // E4
          { midi: 67, duration: 1 }, // G4
          { midi: 67, duration: 1 }, // G4
          { midi: 65, duration: 2 }, // F4
          { midi: 64, duration: 1 }, // E4
          { midi: 65, duration: 1 }, // F4
          { midi: 60, duration: 1 }, // C4
          { midi: 64, duration: 2 }, // E4
          { midi: 67, duration: 2 }, // G4
        ],
      },
      tenor: {
        notes: [
          { midi: 60, duration: 1 }, // C4
          { midi: 60, duration: 1 }, // C4
          { midi: 57, duration: 1 }, // A3
          { midi: 55, duration: 1 }, // G3
          { midi: 57, duration: 1 }, // A3
          { midi: 60, duration: 1 }, // C4
          { midi: 60, duration: 2 }, // C4
          { midi: 57, duration: 1 }, // A3
          { midi: 55, duration: 1 }, // G3
          { midi: 55, duration: 1 }, // G3
          { midi: 53, duration: 2 }, // F3
          { midi: 0, duration: 1, isRest: true },
          { midi: 53, duration: 1 }, // F3
          { midi: 55, duration: 1 }, // G3
          { midi: 57, duration: 1 }, // A3
          { midi: 60, duration: 1 }, // C4
          { midi: 60, duration: 1 }, // C4
          { midi: 60, duration: 1 }, // C4
          { midi: 62, duration: 1 }, // D4
          { midi: 60, duration: 2 }, // C4
          { midi: 55, duration: 1 }, // G3
          { midi: 57, duration: 1 }, // A3
          { midi: 57, duration: 1 }, // A3
          { midi: 55, duration: 2 }, // G3
          { midi: 60, duration: 2 }, // C4
        ],
      },
      bass: {
        notes: [
          { midi: 48, duration: 1 }, // C3
          { midi: 48, duration: 1 }, // C3
          { midi: 45, duration: 1 }, // A2
          { midi: 43, duration: 1 }, // G2
          { midi: 41, duration: 1 }, // F2
          { midi: 41, duration: 1 }, // F2
          { midi: 43, duration: 2 }, // G2
          { midi: 41, duration: 1 }, // F2
          { midi: 40, duration: 1 }, // E2
          { midi: 43, duration: 1 }, // G2
          { midi: 36, duration: 2 }, // C2
          { midi: 0, duration: 1, isRest: true },
          { midi: 36, duration: 1 }, // C2
          { midi: 43, duration: 1 }, // G2
          { midi: 41, duration: 1 }, // F2
          { midi: 41, duration: 1 }, // F2
          { midi: 43, duration: 1 }, // G2
          { midi: 48, duration: 1 }, // C3
          { midi: 43, duration: 1 }, // G2
          { midi: 41, duration: 2 }, // F2
          { midi: 43, duration: 1 }, // G2
          { midi: 41, duration: 1 }, // F2
          { midi: 41, duration: 1 }, // F2
          { midi: 43, duration: 2 }, // G2
          { midi: 48, duration: 2 }, // C3
        ],
      },
    },
  },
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
          'Rock of Ages, cleft for me,',
          'Let me hide myself in Thee;',
          'Let the water and the blood,',
          'From Thy wounded side which flowed,',
          'Be of sin the double cure;',
          'Save from wrath and make me pure.',
        ],
      },
      {
        number: 2,
        lines: [
          'Could my tears forever flow,',
          'Could my zeal no languor know,',
          'These for sin could not atone;',
          'Thou must save, and Thou alone.',
          'In my hand no price I bring,',
          'Simply to the cross I cling.',
        ],
      },
      {
        number: 3,
        lines: [
          'While I draw this fleeting breath,',
          'When mine eyes shall close in death,',
          'When I soar to worlds unknown,',
          'See Thee on Thy judgment throne,',
          'Rock of Ages, cleft for me,',
          'Let me hide myself in Thee.',
        ],
      },
    ],
    voiceParts: {
      soprano: {
        notes: [
          { midi: 70, duration: 1 }, // Bb4
          { midi: 70, duration: 1 }, // Bb4
          { midi: 69, duration: 1 }, // A4
          { midi: 70, duration: 2 }, // Bb4
          { midi: 67, duration: 1 }, // G4
          { midi: 65, duration: 2 }, // F4
          { midi: 62, duration: 1 }, // D4
          { midi: 65, duration: 2 }, // F4
          { midi: 65, duration: 1 }, // F4
          { midi: 67, duration: 1 }, // G4
          { midi: 69, duration: 1 }, // A4
          { midi: 70, duration: 3 }, // Bb4
          { midi: 70, duration: 1 }, // Bb4
          { midi: 70, duration: 1 }, // Bb4
          { midi: 69, duration: 1 }, // A4
          { midi: 70, duration: 2 }, // Bb4
          { midi: 67, duration: 1 }, // G4
          { midi: 65, duration: 2 }, // F4
          { midi: 62, duration: 1 }, // D4
          { midi: 65, duration: 2 }, // F4
          { midi: 65, duration: 1 }, // F4
          { midi: 67, duration: 1 }, // G4
          { midi: 69, duration: 1 }, // A4
          { midi: 70, duration: 3 }, // Bb4
        ],
      },
      alto: {
        notes: [
          { midi: 62, duration: 1 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 65, duration: 1 }, // F4
          { midi: 62, duration: 2 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 60, duration: 2 }, // C4
          { midi: 58, duration: 1 }, // Bb3
          { midi: 60, duration: 2 }, // C4
          { midi: 60, duration: 1 }, // C4
          { midi: 62, duration: 1 }, // D4
          { midi: 65, duration: 1 }, // F4
          { midi: 62, duration: 3 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 65, duration: 1 }, // F4
          { midi: 62, duration: 2 }, // D4
          { midi: 62, duration: 1 }, // D4
          { midi: 60, duration: 2 }, // C4
          { midi: 58, duration: 1 }, // Bb3
          { midi: 60, duration: 2 }, // C4
          { midi: 60, duration: 1 }, // C4
          { midi: 62, duration: 1 }, // D4
          { midi: 65, duration: 1 }, // F4
          { midi: 62, duration: 3 }, // D4
        ],
      },
      tenor: {
        notes: [
          { midi: 58, duration: 1 }, // Bb3
          { midi: 58, duration: 1 }, // Bb3
          { midi: 57, duration: 1 }, // A3
          { midi: 58, duration: 2 }, // Bb3
          { midi: 55, duration: 1 }, // G3
          { midi: 53, duration: 2 }, // F3
          { midi: 50, duration: 1 }, // D3
          { midi: 53, duration: 2 }, // F3
          { midi: 53, duration: 1 }, // F3
          { midi: 55, duration: 1 }, // G3
          { midi: 53, duration: 1 }, // F3
          { midi: 58, duration: 3 }, // Bb3
          { midi: 58, duration: 1 }, // Bb3
          { midi: 58, duration: 1 }, // Bb3
          { midi: 57, duration: 1 }, // A3
          { midi: 58, duration: 2 }, // Bb3
          { midi: 55, duration: 1 }, // G3
          { midi: 53, duration: 2 }, // F3
          { midi: 50, duration: 1 }, // D3
          { midi: 53, duration: 2 }, // F3
          { midi: 53, duration: 1 }, // F3
          { midi: 55, duration: 1 }, // G3
          { midi: 53, duration: 1 }, // F3
          { midi: 58, duration: 3 }, // Bb3
        ],
      },
      bass: {
        notes: [
          { midi: 46, duration: 1 }, // Bb2
          { midi: 46, duration: 1 }, // Bb2
          { midi: 41, duration: 1 }, // F2
          { midi: 46, duration: 2 }, // Bb2
          { midi: 43, duration: 1 }, // G2
          { midi: 41, duration: 2 }, // F2
          { midi: 46, duration: 1 }, // Bb2
          { midi: 41, duration: 2 }, // F2
          { midi: 41, duration: 1 }, // F2
          { midi: 43, duration: 1 }, // G2
          { midi: 41, duration: 1 }, // F2
          { midi: 46, duration: 3 }, // Bb2
          { midi: 46, duration: 1 }, // Bb2
          { midi: 46, duration: 1 }, // Bb2
          { midi: 41, duration: 1 }, // F2
          { midi: 46, duration: 2 }, // Bb2
          { midi: 43, duration: 1 }, // G2
          { midi: 41, duration: 2 }, // F2
          { midi: 46, duration: 1 }, // Bb2
          { midi: 41, duration: 2 }, // F2
          { midi: 41, duration: 1 }, // F2
          { midi: 43, duration: 1 }, // G2
          { midi: 41, duration: 1 }, // F2
          { midi: 46, duration: 3 }, // Bb2
        ],
      },
    },
  },
];

/** Quick lookup by hymn number */
export const hymnMap = new Map(hymns.map(h => [h.number, h]));
