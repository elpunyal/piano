import type { ScoreData, SkillId } from '../types/music';
import { buildMusicXml, type XmlMeasure, type XmlNote } from './musicXmlBuilder';

export interface PianoCourse {
  id: string; order: number; title: string; subtitle: string;
  levelBadge: string; accent: 'amber' | 'sky' | 'violet' | 'emerald';
  estimatedHours: string; description: string; outcomes: string[]; scoreIds: string[];
}
export interface CurriculumModule { id: string; title: string; description: string; scoreIds: string[] }
interface Lesson {
  id: string; title: string; key: string; meter: number; denominator?: number; tempo: number;
  bars: number; difficulty: 1 | 2 | 3 | 4 | 5; skills: SkillId[]; base: number; pattern: number[];
  description: string; rhythm?: number[]; leftPattern?: number[]; leftRhythm?: number[]; dynamics?: string[];
}
const courseSpecs: Array<Omit<PianoCourse, 'scoreIds'> & { lessons: Lesson[] }> = [
  { id: 'course-1-return', order: 1, title: 'Retorno Intermedio Acelerado', subtitle: 'Recupera agilidad, coordinación y pulso', levelBadge: 'Intermedio → Intermedio Alto', accent: 'sky', estimatedHours: '8–10 h', description: 'Una vuelta exigente a la técnica pianística con escalas, arpegios y control rítmico.', outcomes: ['Igualar articulación y velocidad entre manos', 'Dominar arpegios extendidos y octavas', 'Coordinar motivos contrapuntísticos y síncopas'], lessons: [
    { id: 'c1-hanon-virtuoso', title: 'Lección 1.1 — Despertar de Dedos en Do Mayor', key: 'C', meter: 4, tempo: 76, bars: 8, difficulty: 1, skills: ['sight_reading','rhythm'], base: 60, pattern: [0,2,4,5,7,9,7,5,4,2,0,2], rhythm: [1,1,0.5,0.5,1], leftPattern: [-12,-17,-15,-19], leftRhythm: [2,2], description: 'Pieza cálida de cinco dedos en Do mayor: melodía por grados conjuntos con negras y parejas sencillas de corcheas; bajo tranquilo en Do, Sol, La y Fa, sin saltos ni octavas.' },
    { id: 'c1-arpeggios-dm', title: 'Lección 1.2 — Arpegios Suaves y Coordinación', key: 'C', meter: 4, tempo: 86, bars: 8, difficulty: 2, skills: ['hand_independence','sight_reading'], base: 60, pattern: [0,4,7,9,7,4,2,5,9,7,5,2], rhythm: [1,0.5,0.5,1,1], leftPattern: [-12,-5,-8,-3], leftRhythm: [2,2], description: 'Melodía cantabile de negras y corcheas sobre triadas quebradas y notas largas en la izquierda; coordinación serena en Do mayor.' },
    { id: 'c1-polyphony-em', title: 'Lección 1.3 — Frases en Diálogo y Pedal', key: 'G', meter: 4, tempo: 96, bars: 8, difficulty: 3, skills: ['hand_independence','pedal_dynamics'], base: 55, pattern: [0,2,4,7,5,4,2,0,5,7,9,7], rhythm: [0.5,0.5,1,1,0.5,0.5], leftPattern: [-12,-5,-8,-3], leftRhythm: [1,1,2], dynamics: ['p','mp','mf','mp','p','mf','f','p'], description: 'Puente intermedio de frases coordinadas: motivos en corcheas, acompañamiento armónico sencillo, matices y cambios de pedal en las llegadas.' },
    { id: 'c1-syncopation-am', title: 'Lección 1.4 — Agilidad y Groove en La Menor', key: 'A minor', meter: 4, tempo: 108, bars: 8, difficulty: 4, skills: ['rhythm','velocity_agility','hand_independence'], base: 57, pattern: [0,2,3,7,5,3,0,3,5,8,7,5,3,2,0,7], leftPattern: [-12,0,-5,7,-12,0,-5,7], description: 'Finale enérgico de Curso 1: figuras ágiles, síncopas y octavas de acompañamiento que culminan la rampa técnica.' },
  ] },
  { id: 'course-2-epic', order: 2, title: 'Cine Épico y Bandas Sonoras', subtitle: 'Temas heroicos, color y amplitud sonora', levelBadge: 'Intermedio Alto → Avanzado', accent: 'amber', estimatedHours: '10–12 h', description: 'Construye narrativas musicales con melodías amplias, bajos galopantes y pedal limpio.', outcomes: ['Proyectar una melodía sobre acompañamiento', 'Controlar crescendo y cambios de pedal', 'Coordinar saltos, octavas y arpegios'], lessons: [
    { id: 'c2-corsair-main', title: 'Lección 2.1 — El Corsario en 6/8 (Tema Completo en Re Menor)', key: 'D minor', meter: 6, denominator: 8, tempo: 136, bars: 12, difficulty: 4, skills: ['rhythm','hand_independence'], base: 62, pattern: [0,3,5,7,10,12,10,7,5,3,2,0,3,7,10,14], leftPattern: [0,7,12,7,0,7], description: 'Tema original de aventura en 6/8: melodía ascendente y bajo de galope con quintas y octavas.' },
    { id: 'c2-storm-arpeggios', title: 'Lección 2.2 — Tormenta en Alta Mar (Arpegios Épicos)', key: 'C minor', meter: 4, tempo: 128, bars: 8, difficulty: 5, skills: ['velocity_agility','pedal_dynamics'], base: 48, pattern: [0,3,7,12,15,19,24,19,15,12,7,3,0,7,12,15], dynamics: ['p','mp','mf','f','ff','f','mf','p'], description: 'Olas de acordes quebrados en corcheas y semicorcheas con crescendo y renovaciones precisas del pedal.' },
    { id: 'c2-cinema-ballad', title: 'Lección 2.3 — Balada Cinematográfica: Voicing y Pedal de Concierto', key: 'F major', meter: 4, tempo: 84, bars: 8, difficulty: 4, skills: ['pedal_dynamics','hand_independence'], base: 69, pattern: [0,2,5,7,9,12,9,7,5,4,2,0,5,7,9,12], leftPattern: [0,7,12,16,12,7,0,7], description: 'Canto soprano en dedos 4–5 sobre armonía interna y arpegios amplios de décima en la izquierda.' },
    { id: 'c2-epic-octaves', title: 'Lección 2.4 — Finale Sinfónico en Octavas (Sol Menor)', key: 'G minor', meter: 4, tempo: 138, bars: 10, difficulty: 5, skills: ['velocity_agility','rhythm'], base: 55, pattern: [0,12,3,15,7,19,10,22,7,19,5,17,3,15,0,12], leftPattern: [0,12,7,19], description: 'Octavas robustas de mano derecha y saltos dramáticos de bajo hasta una cadencia sinfónica.' },
  ] },
  { id: 'course-3-classical', order: 3, title: 'Repertorio Clásico (Bach, Beethoven, Chopin)', subtitle: 'Forma, contrapunto y expresión', levelBadge: 'Intermedio Alto → Avanzado', accent: 'violet', estimatedHours: '12–14 h', description: 'Estudios originales que exploran lenguajes clásicos, románticos y virtuosísticos.', outcomes: ['Dar continuidad a una textura arpegiada', 'Cantar la melodía con balance y pedal', 'Resolver figuraciones rápidas con claridad'], lessons: [
    { id: 'c3-bach-prelude', title: 'Lección 3.1 — Estudio Polifónico en Do Mayor (Estilo BWV 846)', key: 'C', meter: 4, tempo: 108, bars: 10, difficulty: 4, skills: ['sight_reading','pedal_dynamics'], base: 60, pattern: [0,4,7,12,7,4,7,12,2,5,9,14,9,5,9,14], leftPattern: [0,4,7,12,7,4,7,12], description: 'Armonía arpegiada continua con conducción de voces y bajo que revela cada cambio funcional.' },
    { id: 'c3-chopin-nocturne', title: 'Lección 3.2 — Nocturno Romántico en La Menor', key: 'A minor', meter: 4, tempo: 74, bars: 10, difficulty: 4, skills: ['pedal_dynamics','hand_independence'], base: 76, pattern: [9,7,5,4,2,0,2,5,7,9,12,14,12,9,7,5], leftPattern: [0,7,12,16,12,7,0,7], description: 'Melodía cantabile ornamentada sobre acompañamiento nocturno amplio y pedal sincopado.' },
    { id: 'c3-beethoven-storm', title: 'Lección 3.3 — Sonata Dramática en Do Menor', key: 'C minor', meter: 4, tempo: 128, bars: 10, difficulty: 5, skills: ['velocity_agility','rhythm'], base: 48, pattern: [0,3,7,12,7,3,0,7,10,14,17,22,17,14,10,7], description: 'Figuración de semicorcheas en acordes quebrados, con contrastes de registro y articulación incisiva.' },
    { id: 'c3-concert-waltz', title: 'Lección 3.4 — Vals Brillante de Concierto en Mi Menor', key: 'E', meter: 3, tempo: 144, bars: 10, difficulty: 5, skills: ['velocity_agility','rhythm'], base: 64, pattern: [0,2,4,7,9,11,12,11,9,7,4,2,0,-1,0,4], leftPattern: [0,12,7], description: 'Vals de concierto con saltos de bajo en tres tiempos y escalas cromáticas ágiles.' },
  ] },
  { id: 'course-4-virtuoso', order: 4, title: 'Técnica Avanzada y Virtuosismo (Más Allá)', subtitle: 'Dominio técnico y libertad interpretativa', levelBadge: 'Avanzado → Virtuoso', accent: 'emerald', estimatedHours: '14–16 h', description: 'Desafíos de coordinación, armonía extendida y resistencia escénica.', outcomes: ['Sostener polirritmias con pulso estable', 'Conducir voicings extendidos', 'Integrar técnica y forma en una fantasía final'], lessons: [
    { id: 'c4-polyrhythm-3-2', title: 'Lección 4.1 — Polirritmia 3 contra 2 (Control Total)', key: 'D minor', meter: 4, tempo: 96, bars: 8, difficulty: 5, skills: ['rhythm','hand_independence'], base: 62, pattern: [0,3,5,7,10,12,10,7,5,3,2,0,3,7,10,14], leftPattern: [0,7,12,7,0,7,12,7], description: 'Tresillos de la derecha contra corcheas binarias de la izquierda; siente los puntos de encuentro.' },
    { id: 'c4-modern-voicings', title: 'Lección 4.2 — Armonía Moderna y Voicings (9as, 11as, 13as)', key: 'C', meter: 4, tempo: 92, bars: 8, difficulty: 5, skills: ['pedal_dynamics','hand_independence'], base: 50, pattern: [2,5,9,12,7,10,14,17,0,4,7,11,9,13,16,20], leftPattern: [0,7,10,14,5,12,16,19], description: 'Voicings Dm9 → G13 → Cmaj9 → A7b9 → Dm9 con extensiones repartidas entre ambas manos.' },
    { id: 'c4-double-thirds', title: 'Lección 4.3 — Estudio de Terceras Dobles y Saltos (Sol Menor)', key: 'G minor', meter: 4, tempo: 134, bars: 8, difficulty: 5, skills: ['velocity_agility','sight_reading'], base: 67, pattern: [0,3,2,5,3,7,5,8,7,10,8,12,10,14,12,15], leftPattern: [0,12,7,19,3,15,10,22], description: 'Terceras paralelas rápidas alternadas con desplazamientos amplios de ambas manos.' },
    { id: 'c4-concert-fantasy', title: 'Lección 4.4 — Fantasía de Concierto en Re Menor (Prueba Final)', key: 'D minor', meter: 4, tempo: 132, bars: 12, difficulty: 5, skills: ['velocity_agility','hand_independence','pedal_dynamics'], base: 50, pattern: [0,3,7,12,15,19,24,19,14,10,7,3,5,9,12,17], leftPattern: [0,7,12,16,0,12,7,19], description: 'Capstone con contrapunto, arpegios veloces, armonías amplias al pedal y final heroico en octavas.' },
  ] },
];

function lessonNotes(lesson: Lesson, bar: number): XmlNote[] {
  const notes: XmlNote[] = [];
  const shift = (bar % 4) * 2;
  if (lesson.rhythm) {
    let beat = 0;
    lesson.rhythm.forEach((duration, i) => {
      const offset = lesson.pattern[(i + bar) % lesson.pattern.length] + (lesson.id === 'c1-polyphony-em' ? shift : 0);
      notes.push({ pitch: lesson.base + offset, startBeat: beat, durationBeats: duration, hand: 'right', fingering: i % 5 + 1, velocityTarget: 74 });
      if (lesson.id === 'c1-syncopation-am') notes.push({ pitch: lesson.base + offset + 12, startBeat: beat, durationBeats: duration, hand: 'right', fingering: i % 5 + 1, velocityTarget: 68 });
      beat += duration;
    });
    const left = lesson.leftPattern ?? [0, 7, 12, 7];
    let leftBeat = 0;
    (lesson.leftRhythm ?? Array(8).fill(lesson.meter / 8)).forEach((duration, i) => {
      notes.push({ pitch: lesson.base + left[(i + bar) % left.length], startBeat: leftBeat, durationBeats: duration, hand: 'left', fingering: i % 5 + 1, velocityTarget: 58 });
      leftBeat += duration;
    });
    return notes;
  }
  for (let i = 0; i < 16; i++) {
    const offset = lesson.pattern[(i + bar) % lesson.pattern.length] + shift;
    const octave = lesson.id.includes('octaves') || lesson.id.includes('final') ? 12 : 0;
    notes.push({ pitch: lesson.base + offset, startBeat: i * lesson.meter / 16, durationBeats: lesson.meter / 16, hand: 'right', fingering: i % 5 + 1, velocityTarget: 78 });
    if (octave) notes.push({ pitch: lesson.base + offset + octave, startBeat: i * lesson.meter / 16, durationBeats: lesson.meter / 16, hand: 'right', fingering: i % 5 + 1, velocityTarget: 70 });
  }
  const left = lesson.leftPattern ?? [0, 7, 12, 7, 5, 12, 7, 12];
  for (let i = 0; i < 8; i++) notes.push({ pitch: lesson.base - 24 + left[(i + bar) % left.length] + (bar % 3), startBeat: i * lesson.meter / 8, durationBeats: lesson.meter / 8, hand: 'left', fingering: (i % 5) + 1, velocityTarget: 62 });
  return notes;
}
const lessons = courseSpecs.flatMap((course) => course.lessons.map((lesson) => ({ course, lesson })));
export const ALL_SCORES: ScoreData[] = lessons.map(({ course, lesson }) => {
  const measures: XmlMeasure[] = Array.from({ length: lesson.bars }, (_, bar) => ({ notes: lessonNotes(lesson, bar), dynamics: lesson.dynamics?.[bar] }));
  const built = buildMusicXml(measures, { title: lesson.title, keySignature: lesson.key, timeSignature: { numerator: lesson.meter, denominator: lesson.denominator ?? 4 }, tempoBpm: lesson.tempo });
  return { id: lesson.id, title: lesson.title, composer: 'Estudio original', moduleId: course.id, difficulty: lesson.difficulty, tempoBpm: lesson.tempo, timeSignature: { numerator: lesson.meter, denominator: lesson.denominator ?? 4 }, keySignature: lesson.key, musicXml: built.musicXml, expectedNotes: built.expectedNotes, totalMeasures: lesson.bars, focusSkills: lesson.skills, description: lesson.description, tips: ['Estudia el gesto sin tensión y con subdivisión audible.', 'Escucha el balance y renueva el pedal en cada armonía.'] };
});
export const COURSES: PianoCourse[] = courseSpecs.map(({ lessons: courseLessons, ...course }) => ({ ...course, scoreIds: courseLessons.map((lesson) => lesson.id) }));
export const DEFAULT_START_SCORE_ID = 'c2-corsair-main';
export const CURRICULUM_MODULES: CurriculumModule[] = COURSES.map((course) => ({ id: course.id, title: course.title, description: course.description, scoreIds: course.scoreIds }));
