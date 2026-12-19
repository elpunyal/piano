import type { ExpectedNote } from '../types/music';

export interface XmlNote {
  pitch: number;
  startBeat: number;
  durationBeats: number;
  hand: 'right' | 'left';
  velocityTarget?: number;
  fingering?: number;
  chordSymbol?: string;
}
export interface XmlMeasure { notes: XmlNote[]; dynamics?: string }
export interface MusicXmlOptions {
  title: string;
  keySignature?: string;
  timeSignature?: { numerator: number; denominator: number };
  tempoBpm?: number;
}

const FIFTHS: Record<string, number> = {
  C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1, Bb: -2, Eb: -3,
  'A minor': 0, 'D minor': -1, 'G minor': -2, 'F major': -1,
};
const STEPS = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'];
const ALTERS = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];

function pitchXml(midi: number): string {
  const pitchClass = midi % 12;
  return `<pitch><step>${STEPS[pitchClass]}</step>${ALTERS[pitchClass] ? `<alter>${ALTERS[pitchClass]}</alter>` : ''}<octave>${Math.floor(midi / 12) - 1}</octave></pitch>`;
}

function noteType(duration: number): string {
  if (duration >= 4) return 'whole';
  if (duration >= 2) return 'half';
  if (duration >= 1) return 'quarter';
  return 'eighth';
}

export function buildMusicXml(measures: XmlMeasure[], options: MusicXmlOptions): { musicXml: string; expectedNotes: ExpectedNote[] } {
  const expectedNotes: ExpectedNote[] = [];
  const numerator = options.timeSignature?.numerator ?? 4;
  const denominator = options.timeSignature?.denominator ?? 4;
  const divisions = 12;
  const xmlMeasures = measures.map((measure, measureIndex) => {
    measure.notes.forEach((note, noteIndex) => {
      expectedNotes.push({
        id: `m${measureIndex + 1}-n${noteIndex}`,
        pitch: note.pitch,
        startBeat: measureIndex * numerator + note.startBeat,
        durationBeats: note.durationBeats,
        measure: measureIndex + 1,
        hand: note.hand,
        velocityTarget: note.velocityTarget,
        fingering: note.fingering,
        chordSymbol: note.chordSymbol,
      });
    });
    const renderHand = (hand: XmlNote['hand']) => {
      const notes = measure.notes.filter((note) => note.hand === hand).sort((a, b) => a.startBeat - b.startBeat);
      let cursor = 0;
      let totalDuration = 0;
      const xml = notes.map((note, index) => {
        const chordNote = index > 0 && notes[index - 1].startBeat === note.startBeat;
        const offset = Math.max(0, Math.round((note.startBeat - cursor) * divisions));
        const duration = Math.max(1, Math.round(note.durationBeats * divisions));
        const forward = offset > 0 ? `<forward><duration>${offset}</duration></forward>` : '';
        const chordMark = chordNote ? '<chord/>' : '';
        const chord = note.chordSymbol ? `<harmony><root><root-step>${note.chordSymbol[0]}</root-step></root><kind>major</kind></harmony>` : '';
        const fingering = note.fingering ? `<notations><technical><fingering>${note.fingering}</fingering></technical></notations>` : '';
        if (!chordNote) { cursor = note.startBeat + note.durationBeats; totalDuration += duration; }
        return `${forward}${chord}<note>${chordMark}${pitchXml(note.pitch)}<duration>${duration}</duration><voice>${hand === 'right' ? 1 : 2}</voice><type>${noteType(note.durationBeats)}</type>${fingering}<staff>${hand === 'right' ? 1 : 2}</staff></note>`;
      }).join('');
      return { xml, totalDuration, hasNotes: notes.length > 0 };
    };
    const right = renderHand('right');
    const left = renderHand('left');
    const noteXml = `${right.xml}${right.hasNotes && left.hasNotes ? `<backup><duration>${right.totalDuration}</duration></backup>` : ''}${left.xml}`;
    const attributes = measureIndex === 0
      ? `<attributes><divisions>${divisions}</divisions><key><fifths>${FIFTHS[options.keySignature ?? 'C'] ?? 0}</fifths></key><time><beats>${numerator}</beats><beat-type>${denominator}</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>`
      : '';
    const direction = measure.dynamics ? `<direction><direction-type><dynamics><${measure.dynamics}/></dynamics></direction-type></direction>` : '';
    return `<measure number="${measureIndex + 1}">${attributes}${direction}${noteXml}</measure>`;
  }).join('');
  const tempo = options.tempoBpm ? `<direction><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${options.tempoBpm}</per-minute></metronome></direction-type><sound tempo="${options.tempoBpm}"/></direction>` : '';
  const musicXml = `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><work><work-title>${options.title}</work-title></work><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${tempo}${xmlMeasures}</part></score-partwise>`;
  return { musicXml, expectedNotes };
}
