const SHARP_NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
const NATURAL = [0, 2, 4, 5, 7, 9, 11];
let sequence = 0;

export interface SightReadingChallenge {
  id: string; clef: 'treble' | 'bass'; pitch: number; noteName: string;
  spanishName: string; staffPosition: number; hint: string;
}

export function formatSpanishNoteName(midi: number): string {
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) throw new RangeError('MIDI pitch must be an integer from 0 to 127');
  return `${SHARP_NAMES[midi % 12]} ${Math.floor(midi / 12) - 1}`;
}

export function generateSightReadingChallenge(difficulty: 1 | 2 | 3, clefMode: 'treble' | 'bass' | 'grand', previousPitch?: number): SightReadingChallenge {
  const clef = clefMode === 'grand' ? (sequence % 2 ? 'bass' : 'treble') : clefMode;
  const ranges = difficulty === 1 ? [60, 72] : difficulty === 2 ? [53, 79] : [48, 84];
  const candidates: number[] = [];
  for (let pitch = ranges[0]; pitch <= ranges[1]; pitch++) {
    if (difficulty === 1 && !NATURAL.includes(pitch % 12)) continue;
    if (difficulty === 2 && ![1, 6, 10].includes(pitch % 12) && !NATURAL.includes(pitch % 12)) continue;
    candidates.push(pitch);
  }
  const available = candidates.filter((pitch) => pitch !== previousPitch);
  const pitch = available[sequence % available.length];
  sequence++;
  const letterIndex = [0, 2, 4, 5, 7, 9, 11].indexOf(pitch % 12);
  const octave = Math.floor(pitch / 12) - 1;
  const diatonic = octave * 7 + letterIndex;
  const middleC = 4 * 7;
  return {
    id: `sight-${sequence}`, clef, pitch, noteName: `${['C', 'D', 'E', 'F', 'G', 'A', 'B'][letterIndex]}${octave}`,
    spanishName: formatSpanishNoteName(pitch), staffPosition: diatonic - middleC,
    hint: clef === 'treble' ? 'La clave de Sol sitúa el Sol en la segunda línea.' : 'La clave de Fa sitúa el Fa en la cuarta línea.',
  };
}

export interface ChordChallenge {
  id: string; symbol: string; nameEs: string; rootPitch: number; requiredPitchClasses: number[];
  examplePitches: number[]; inversionHint: string; explanationEs: string;
}

type ChordDefinition = [string, string, number, number[], number?];
const CHORDS: Record<1 | 2 | 3, ChordDefinition[]> = {
  1: [['C', 'Do mayor', 60, [0, 4, 7]], ['Dm', 'Re menor', 62, [2, 5, 9]], ['Em', 'Mi menor', 64, [4, 7, 11]], ['F', 'Fa mayor', 65, [5, 9, 0]], ['G', 'Sol mayor', 67, [7, 11, 2]], ['Am', 'La menor', 69, [9, 0, 4]], ['Bb', 'Si bemol mayor', 70, [10, 2, 5]]],
  2: [['G7', 'Sol séptima dominante', 67, [7, 11, 2, 5]], ['A7', 'La séptima dominante', 69, [9, 1, 4, 7]], ['Dm7', 'Re menor séptima', 62, [2, 5, 9, 0]], ['Cmaj7', 'Do mayor séptima', 60, [0, 4, 7, 11]], ['Fm7', 'Fa menor séptima', 65, [5, 8, 0, 3]]],
  3: [['Dm/F', 'Re menor en primera inversión', 62, [2, 5, 9], 5], ['C/E', 'Do mayor en primera inversión', 60, [0, 4, 7], 4], ['G/B', 'Sol mayor en primera inversión', 67, [7, 11, 2], 11], ['Bdim7', 'Si disminuido séptima', 71, [11, 2, 5, 8]], ['Gm9', 'Sol menor novena', 67, [7, 10, 2, 5, 9]]],
};
let chordSequence = 0;

export function generateChordChallenge(difficulty: 1 | 2 | 3, previousSymbol?: string): ChordChallenge {
  const choices = CHORDS[difficulty].filter(([symbol]) => symbol !== previousSymbol);
  const [symbol, nameEs, rootPitch, requiredPitchClasses, bassClass] = choices[chordSequence++ % choices.length];
  return {
    id: `chord-${chordSequence}`, symbol, nameEs, rootPitch, requiredPitchClasses: [...requiredPitchClasses],
    examplePitches: requiredPitchClasses.map((pitchClass, index) => 48 + pitchClass + (index > 0 && pitchClass <= requiredPitchClasses[index - 1] ? 12 : 0)),
    inversionHint: bassClass === undefined ? 'Empieza por la fundamental.' : `La nota más grave debe ser ${SHARP_NAMES[bassClass]}.`,
    explanationEs: `${nameEs}: reúne sus notas por clases de altura; puedes elegir cualquier octava.`,
  };
}

export function checkChordAnswer(challenge: ChordChallenge, heldPitches: number[]): { matched: boolean; missingCount: number; wrongPitches: number[] } {
  const classes = new Set(heldPitches.map((pitch) => ((pitch % 12) + 12) % 12));
  const required = new Set(challenge.requiredPitchClasses);
  const missingCount = [...required].filter((pitchClass) => !classes.has(pitchClass)).length;
  const wrongPitches = heldPitches.filter((pitch) => !required.has(((pitch % 12) + 12) % 12));
  const slash = challenge.symbol.includes('/');
  const expectedBass = slash ? ({ 'Dm/F': 5, 'C/E': 4, 'G/B': 11 } as Record<string, number>)[challenge.symbol] : undefined;
  const bassMatches = expectedBass === undefined || heldPitches.length > 0 && ((Math.min(...heldPitches) % 12) + 12) % 12 === expectedBass;
  return { matched: missingCount === 0 && wrongPitches.length === 0 && bassMatches, missingCount, wrongPitches };
}
