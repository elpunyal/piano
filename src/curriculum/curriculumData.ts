import type { ScoreData, SkillId } from '../types/music';
import { buildMusicXml, type XmlMeasure, type XmlNote } from './musicXmlBuilder';

export interface CurriculumModule {
  id: string;
  title: string;
  description: string;
  scoreIds: string[];
}
interface Piece {
  id: string; title: string; description: string; moduleId: string; difficulty: 1 | 2 | 3 | 4 | 5;
  tempo: number; key: string; meter: number; denominator?: number; skills: SkillId[];
  measures: Array<{ right: number[]; left: number[]; chord?: string; rhythm?: number[] }>;
  rightVelocity?: number; leftVelocity?: number;
}
const pieces: Piece[] = [
  { id: 'diag-sight-reading', title: 'Lectura a primera vista', description: 'Lectura en Sol y Fa: melodía por grados conjuntos y terceras sobre bajos de tónica y quinta.', moduleId: 'diagnostic', difficulty: 2, tempo: 76, key: 'C', meter: 4, skills: ['sight_reading'], measures: [
    { right: [60, 62, 64, 67], left: [36, 43, 36, 43] }, { right: [65, 64, 62, 60], left: [41, 48, 41, 48] },
    { right: [60, 64, 62, 65], left: [43, 50, 43, 50] }, { right: [67, 65, 62, 60], left: [36, 43, 36, 43] },
  ] },
  { id: 'diag-rhythm', title: 'Precisión rítmica y síncopas', description: 'Negras, pares de corcheas y síncopas con puntillo en Do mayor.', moduleId: 'diagnostic', difficulty: 2, tempo: 80, key: 'C', meter: 4, skills: ['rhythm'], measures: [
    { right: [60, 62, 64, 65], left: [36, 48, 36, 48], rhythm: [1, 1, 1, 1] }, { right: [67, 69, 67, 65], left: [41, 53, 41, 53], rhythm: [.5, .5, 1.5, .5] },
    { right: [64, 65, 67, 69], left: [43, 55, 43, 55], rhythm: [1, .5, .5, 1] }, { right: [72, 69, 67, 60], left: [36, 48, 36, 48], rhythm: [1.5, .5, 1, 1] },
  ] },
  { id: 'diag-independence', title: 'Independencia de manos', description: 'Melodía cantabile en Sol mayor sobre bajo Alberti G–D–B–D.', moduleId: 'diagnostic', difficulty: 3, tempo: 72, key: 'G', meter: 4, skills: ['hand_independence'], measures: [
    { right: [67, 69, 71, 74], left: [43, 50, 47, 50] }, { right: [76, 74, 71, 69], left: [43, 50, 47, 50] },
    { right: [67, 71, 74, 79], left: [45, 52, 48, 52] }, { right: [74, 71, 69, 67], left: [43, 50, 47, 50] },
  ] },
  { id: 'diag-pedal', title: 'Control de pedal y dinámica', description: 'Acordes quebrados con límites armónicos claros: I–vi–IV–V.', moduleId: 'diagnostic', difficulty: 3, tempo: 68, key: 'C', meter: 4, skills: ['pedal_dynamics'], measures: [
    { right: [60, 64, 67, 72], left: [36, 48, 52, 55], chord: 'C' }, { right: [57, 60, 64, 69], left: [33, 45, 48, 52], chord: 'A' },
    { right: [53, 57, 60, 65], left: [29, 41, 45, 48], chord: 'F' }, { right: [55, 59, 62, 67], left: [31, 43, 47, 50], chord: 'G' },
  ] },
  { id: 'm1-hanon-agile', title: 'Hanon #1 adaptado', description: 'Patrón clásico de cinco dedos en octavas paralelas; igualdad y soltura.', moduleId: 'mod-1-wakeup', difficulty: 2, tempo: 88, key: 'C', meter: 4, skills: ['velocity_agility'], measures: [
    { right: [60, 64, 65, 67, 69, 67, 65, 64], left: [48, 52, 53, 55, 57, 55, 53, 52] },
    { right: [62, 65, 67, 69, 71, 69, 67, 65], left: [50, 53, 55, 57, 59, 57, 55, 53] },
    { right: [64, 67, 69, 71, 72, 71, 69, 67], left: [52, 55, 57, 59, 60, 59, 57, 55] },
    { right: [60, 64, 65, 67, 69, 67, 65, 60], left: [48, 52, 53, 55, 57, 55, 53, 48] },
  ] },
  { id: 'm1-scales-dminor', title: 'Escala y arpegio de Re menor', description: 'Re menor armónica ascendente y descendente, con arpegio de tónica.', moduleId: 'mod-1-wakeup', difficulty: 3, tempo: 76, key: 'D minor', meter: 4, skills: ['velocity_agility'], measures: [
    { right: [62, 64, 65, 67, 69, 70, 73, 74], left: [38, 45, 50, 53] }, { right: [73, 70, 69, 67, 65, 64, 62, 74], left: [38, 45, 50, 53] },
    { right: [62, 65, 69, 74, 69, 65, 62, 65], left: [38, 45, 50, 53] }, { right: [74, 73, 70, 69, 67, 65, 64, 62], left: [38, 45, 50, 53] },
  ] },
  { id: 'm1-sight-waltz', title: 'Vals con alteraciones', description: 'Vals en Sol mayor con Fa sostenido y cromatismos de paso; bajo oom-pah-pah.', moduleId: 'mod-1-wakeup', difficulty: 3, tempo: 90, key: 'G', meter: 3, skills: ['sight_reading'], measures: [
    { right: [67, 71, 74, 73, 71, 69], left: [43, 59, 62] }, { right: [74, 76, 78, 76, 74, 71], left: [43, 59, 62] },
    { right: [69, 73, 76, 75, 73, 71], left: [38, 55, 59] }, { right: [74, 71, 69, 67, 66, 67], left: [43, 59, 62] },
  ] },
  { id: 'm2-alberti-mozart', title: 'Bajo Alberti y fraseo', description: 'Frase sonatina de seis compases: MD cantabile frente a MI ligera.', moduleId: 'mod-2-rhythm', difficulty: 3, tempo: 96, key: 'C', meter: 4, skills: ['hand_independence'], measures: [
    { right: [72, 74, 76, 72], left: [48, 55, 52, 55] }, { right: [76, 79, 77, 76], left: [48, 55, 52, 55] },
    { right: [74, 72, 71, 69], left: [41, 57, 60, 57] }, { right: [72, 74, 76, 79], left: [41, 57, 60, 57] },
    { right: [79, 77, 76, 74], left: [43, 55, 59, 55] }, { right: [72, 71, 69, 67], left: [43, 55, 59, 55] },
  ] },
  { id: 'm2-corsair-6-8', title: 'Estudio épico en 6/8', description: 'Tema original heroico en Re menor, con bajo galopante y melodía ascendente.', moduleId: 'mod-2-rhythm', difficulty: 4, tempo: 132, key: 'D minor', meter: 6, denominator: 8, skills: ['rhythm', 'hand_independence'], measures: [
    { right: [62, 65, 67, 67, 67, 69], left: [38, 45, 38, 45, 38, 45] }, { right: [67, 69, 70, 70, 70, 72], left: [34, 41, 34, 41, 34, 41] },
    { right: [70, 72, 69, 69, 69, 67], left: [36, 43, 36, 43, 36, 43] }, { right: [67, 65, 67, 62, 65, 67], left: [33, 40, 33, 40, 33, 40] },
    { right: [62, 65, 69, 74, 72, 69], left: [38, 45, 38, 45, 38, 45] }, { right: [70, 69, 67, 65, 62, 65], left: [34, 41, 34, 41, 34, 41] },
    { right: [67, 70, 74, 77, 74, 70], left: [36, 43, 36, 43, 36, 43] }, { right: [69, 67, 65, 62, 62, 62], left: [33, 40, 33, 40, 33, 40] },
  ] },
  { id: 'm2-syncopated-groove', title: 'Síncopas y acentos cruzados', description: 'Pulso grave estable en La menor frente a acordes agudos a contratiempo.', moduleId: 'mod-2-rhythm', difficulty: 3, tempo: 100, key: 'A minor', meter: 4, skills: ['rhythm', 'hand_independence'], measures: [
    { right: [69, 72, 76, 72], left: [45, 57, 45, 57], rhythm: [.5, 1.5, .5, 1.5] }, { right: [72, 76, 79, 76], left: [41, 53, 41, 53], rhythm: [.5, 1.5, .5, 1.5] },
    { right: [70, 74, 77, 74], left: [43, 55, 43, 55], rhythm: [.5, 1.5, .5, 1.5] }, { right: [69, 72, 76, 81], left: [45, 57, 45, 57], rhythm: [.5, 1.5, .5, 1.5] },
  ] },
  { id: 'm3-syncopated-pedal', title: 'Pedal sincopado limpio', description: 'Balada con cambios armónicos por compás; cambiá el pedal tras cada ataque.', moduleId: 'mod-3-pedal', difficulty: 4, tempo: 72, key: 'F', meter: 4, skills: ['pedal_dynamics'], measures: [
    { right: [65, 69, 72, 77], left: [41, 48, 53, 57], chord: 'F' }, { right: [62, 65, 69, 74], left: [38, 45, 50, 53], chord: 'D' },
    { right: [70, 74, 77, 82], left: [34, 46, 50, 53], chord: 'B' }, { right: [72, 76, 79, 84], left: [36, 48, 52, 55], chord: 'C' },
    { right: [69, 72, 76, 81], left: [33, 45, 48, 52], chord: 'A' }, { right: [62, 65, 69, 74], left: [38, 45, 50, 53], chord: 'D' },
  ] },
  { id: 'm3-nocturne-voicing', title: 'Nocturno en La menor', description: 'Melodía cantabile destacada sobre arpegios amplios y suaves.', moduleId: 'mod-3-pedal', difficulty: 4, tempo: 68, key: 'A minor', meter: 4, skills: ['pedal_dynamics', 'hand_independence'], rightVelocity: 88, leftVelocity: 52, measures: [
    { right: [76, 74, 72, 69], left: [45, 52, 57, 60] }, { right: [72, 76, 79, 81], left: [41, 48, 53, 57] }, { right: [79, 76, 74, 72], left: [38, 45, 50, 53] },
    { right: [69, 72, 76, 79], left: [36, 43, 48, 52] }, { right: [81, 79, 76, 72], left: [33, 40, 45, 48] }, { right: [76, 72, 69, 64], left: [45, 52, 57, 60] },
  ] },
  { id: 'm4-bach-prelude-study', title: 'Estudio polifónico en Do', description: 'Arpegios continuos en el espíritu del preludio BWV 846, con conducción armónica.', moduleId: 'mod-4-beyond', difficulty: 4, tempo: 92, key: 'C', meter: 4, skills: ['sight_reading', 'pedal_dynamics'], measures: [
    { right: [60, 64, 67, 72, 67, 64, 67, 72], left: [36, 48, 52, 55], chord: 'C' }, { right: [62, 65, 69, 72, 69, 65, 69, 72], left: [36, 48, 50, 53], chord: 'D' },
    { right: [59, 62, 65, 67, 65, 62, 65, 67], left: [35, 47, 50, 53], chord: 'G' }, { right: [60, 64, 67, 72, 67, 64, 67, 72], left: [36, 48, 52, 55], chord: 'C' },
    { right: [57, 60, 64, 69, 64, 60, 64, 69], left: [33, 45, 48, 52], chord: 'A' }, { right: [62, 65, 69, 74, 69, 65, 69, 74], left: [36, 48, 50, 53], chord: 'D' },
  ] },
  { id: 'm4-virtuoso-etude', title: 'Estudio virtuoso en Sol menor', description: 'Octavas dramáticas en MD y saltos de bajo veloces para superar tu nivel anterior.', moduleId: 'mod-4-beyond', difficulty: 5, tempo: 116, key: 'G minor', meter: 4, skills: ['velocity_agility'], measures: [
    { right: [67, 79, 70, 82, 74, 86, 77, 89], left: [31, 43, 38, 50] }, { right: [70, 82, 74, 86, 77, 89, 79, 91], left: [34, 46, 31, 43] },
    { right: [72, 84, 75, 87, 79, 91, 82, 94], left: [36, 48, 31, 43] }, { right: [74, 86, 77, 89, 70, 82, 67, 79], left: [38, 50, 34, 46] },
    { right: [77, 89, 74, 86, 72, 84, 70, 82], left: [31, 43, 36, 48] }, { right: [67, 79, 70, 82, 74, 86, 67, 79], left: [31, 43, 38, 50] },
  ] },
];

function notesForMeasure(piece: Piece, measureIndex: number): XmlNote[] {
  const measure = piece.measures[measureIndex];
  const count = measure.right.length;
  const beatSpacing = piece.meter / count;
  const notes: XmlNote[] = [];
  measure.right.forEach((pitch, index) => notes.push({
    pitch, startBeat: index * beatSpacing, durationBeats: measure.rhythm?.[index] ?? beatSpacing,
    hand: 'right', fingering: index % 5 + 1, velocityTarget: piece.rightVelocity ?? 76,
    chordSymbol: index === 0 ? measure.chord : undefined,
  }));
  measure.left.forEach((pitch, index) => notes.push({
    pitch, startBeat: index * (piece.meter / measure.left.length), durationBeats: piece.meter / measure.left.length,
    hand: 'left', fingering: index % 5 + 1, velocityTarget: piece.leftVelocity ?? 62,
  }));
  return notes;
}

export const ALL_SCORES: ScoreData[] = pieces.map((piece) => {
  const denominator = piece.denominator ?? 4;
  const measures: XmlMeasure[] = piece.measures.map((_, index) => ({ notes: notesForMeasure(piece, index) }));
  const built = buildMusicXml(measures, {
    title: piece.title, keySignature: piece.key,
    timeSignature: { numerator: piece.meter, denominator }, tempoBpm: piece.tempo,
  });
  return {
    id: piece.id, title: piece.title, composer: 'Estudio original', moduleId: piece.moduleId,
    difficulty: piece.difficulty, tempoBpm: piece.tempo,
    timeSignature: { numerator: piece.meter, denominator }, keySignature: piece.key,
    musicXml: built.musicXml, expectedNotes: built.expectedNotes, totalMeasures: measures.length,
    focusSkills: piece.skills, description: piece.description,
    tips: ['Empezá despacio y con pulso estable.', 'Escuchá el equilibrio entre ambas manos.'],
  };
});

const moduleDefinitions: Array<[string, string]> = [
  ['diagnostic', 'Diagnóstico Inicial'], ['mod-1-wakeup', 'Módulo 1: Despertar Dedos y Lectura'],
  ['mod-2-rhythm', 'Módulo 2: Independencia y Ritmo Épico'], ['mod-3-pedal', 'Módulo 3: Pedal Sustain y Musicalidad'],
  ['mod-4-beyond', 'Módulo 4: Repertorio y Más Allá'],
];
export const CURRICULUM_MODULES: CurriculumModule[] = moduleDefinitions.map(([id, title]) => ({
  id, title, description: 'Recuperá fluidez paso a paso y superá tu nivel anterior.',
  scoreIds: ALL_SCORES.filter((score) => score.moduleId === id).map((score) => score.id),
}));
