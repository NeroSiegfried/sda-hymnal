import { XMLParser, XMLBuilder } from 'fast-xml-parser';
import { Hymn, VoicePartData } from '../types';

/* ══════════════════════════════════════════════════════════════
   HELPERS
   ══════════════════════════════════════════════════════════════ */

const getArray = (val: any) => {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
};

function serializeHymn(hymn: Hymn) {
  return {
    Number: hymn.number,
    Title: hymn.title,
    Author: hymn.author || '',
    Composer: hymn.composer || '',
    TuneName: hymn.tuneName || '',
    TimeSignature: hymn.timeSignature,
    KeySignature: hymn.keySignature,
    Tempo: hymn.tempo,
    SectionIds: {
      SectionId: hymn.sectionIds.length > 0 ? hymn.sectionIds : [''],
    },
    Verses: {
      Verse: hymn.verses.map(v => ({
        Number: v.number,
        Lines: { Line: v.lines },
      })),
    },
    VoiceParts: {
      Soprano: serializeVoicePart(hymn.voiceParts.soprano),
      Alto: serializeVoicePart(hymn.voiceParts.alto),
      Tenor: serializeVoicePart(hymn.voiceParts.tenor),
      Bass: serializeVoicePart(hymn.voiceParts.bass),
    },
  };
}

function serializeVoicePart(part: VoicePartData) {
  return {
    Note: part.notes.map(n => {
      const result: any = {
        Midi: n.midi,
        Duration: n.duration,
      };
      if (n.isRest) result.IsRest = true;
      if (n.noteType) result.NoteType = n.noteType;
      if (n.syllable) result.Syllable = n.syllable;
      if (n.barBefore) result.BarBefore = true;
      if (n.tieToNext) result.TieToNext = true;
      if (n.slurStart) result.SlurStart = true;
      if (n.slurEnd) result.SlurEnd = true;
      return result;
    }),
  };
}

function parseHymnNode(h: any): Hymn {
  const parseVoicePart = (part: any): VoicePartData => {
    if (!part || !part.Note) return { notes: [] };
    const notes = getArray(part.Note).map((n: any) => ({
      midi: Number(n.Midi) || 0,
      duration: Number(n.Duration) || 1,
      isRest: !!n.IsRest,
      noteType: n.NoteType,
      syllable: n.Syllable,
      barBefore: !!n.BarBefore,
      tieToNext: !!n.TieToNext,
      slurStart: !!n.SlurStart,
      slurEnd: !!n.SlurEnd,
    }));
    return { notes };
  };

  return {
    number: Number(h.Number) || 0,
    title: h.Title || 'Unknown Title',
    author: h.Author || undefined,
    composer: h.Composer || undefined,
    tuneName: h.TuneName || undefined,
    timeSignature: h.TimeSignature || '4/4',
    keySignature: h.KeySignature || 'C',
    tempo: Number(h.Tempo) || 100,
    sectionIds: h.SectionIds
      ? getArray(h.SectionIds.SectionId).map(String).filter((s: string) => s.length > 0)
      : [],
    verses: h.Verses
      ? getArray(h.Verses.Verse).map((v: any) => ({
          number: Number(v.Number) || 1,
          lines: v.Lines ? getArray(v.Lines.Line).map(String) : [],
        }))
      : [],
    voiceParts: {
      soprano: parseVoicePart(h.VoiceParts?.Soprano),
      alto: parseVoicePart(h.VoiceParts?.Alto),
      tenor: parseVoicePart(h.VoiceParts?.Tenor),
      bass: parseVoicePart(h.VoiceParts?.Bass),
    },
  };
}

function createXmlParser() {
  return new XMLParser({
    ignoreAttributes: false,
    parseTagValue: true,
    isArray: (name) => ['Line', 'Note', 'Verse', 'SectionId', 'Hymn'].includes(name),
  });
}

function createXmlBuilder() {
  return new XMLBuilder({ ignoreAttributes: false, format: true });
}

/* ══════════════════════════════════════════════════════════════
   SINGLE HYMN EXPORT / IMPORT
   ══════════════════════════════════════════════════════════════ */

/**
 * Converts a single Hymn object to an XML string.
 * Wraps it in a <Hymnal> root so the format is always consistent.
 */
export function exportHymnToXml(hymn: Hymn): string {
  return exportHymnsToXml([hymn]);
}

/**
 * Parses an XML string and returns the first Hymn found.
 * Accepts both <Hymnal><Hymn>…</Hymn></Hymnal> and bare <Hymn>…</Hymn>.
 */
export function importHymnFromXml(xmlString: string): Hymn {
  const hymns = importHymnsFromXml(xmlString);
  if (hymns.length === 0) {
    throw new Error('No hymns found in XML file.');
  }
  return hymns[0];
}

/* ══════════════════════════════════════════════════════════════
   MULTI-HYMN EXPORT / IMPORT  (collection / database transfer)
   ══════════════════════════════════════════════════════════════ */

/**
 * Exports multiple hymns into a single XML string wrapped in a <Hymnal> root.
 *
 * ```xml
 * <?xml version="1.0" encoding="UTF-8"?>
 * <Hymnal>
 *   <Hymn>…</Hymn>
 *   <Hymn>…</Hymn>
 * </Hymnal>
 * ```
 */
export function exportHymnsToXml(hymns: Hymn[]): string {
  const data = {
    Hymnal: {
      Hymn: hymns.map(serializeHymn),
    },
  };
  const builder = createXmlBuilder();
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + builder.build(data);
}

/**
 * Parses an XML string containing one or more hymns.
 * Accepts either:
 *  - `<Hymnal><Hymn>…</Hymn>…</Hymnal>`  (collection)
 *  - `<Hymn>…</Hymn>`                     (single, legacy)
 */
export function importHymnsFromXml(xmlString: string): Hymn[] {
  const parser = createXmlParser();
  const parsed = parser.parse(xmlString);
  if (!parsed) throw new Error('Invalid XML: could not parse content.');

  // Collection format: <Hymnal><Hymn>…</Hymn></Hymnal>
  if (parsed.Hymnal?.Hymn) {
    return getArray(parsed.Hymnal.Hymn).map(parseHymnNode);
  }

  // Legacy / bare format: <Hymn>…</Hymn>
  if (parsed.Hymn) {
    return getArray(parsed.Hymn).map(parseHymnNode);
  }

  throw new Error('Invalid XML: Missing <Hymnal> or <Hymn> root element.');
}