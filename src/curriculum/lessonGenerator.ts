import { buildMusicXml, type XmlNote } from './musicXmlBuilder';
import type { LessonGuide } from './lessonGuides';
import type { ScoreData, SkillId, StudentProgress } from '../types/music';

export type GeneratedLessonStyle = 'auto' | 'arpeggios' | 'epic_6_8' | 'polyrhythm_syncopation' | 'pedal_voicing' | 'octaves_agility';
export type GeneratedLessonResult = {
  score: ScoreData;
  guide: LessonGuide;
  chosenStyle: Exclude<GeneratedLessonStyle, 'auto'>;
  targetSkill: SkillId;
};

const SKILLS: SkillId[] = ['sight_reading', 'rhythm', 'hand_independence', 'pedal_dynamics', 'velocity_agility'];
const STYLE_BY_SKILL: Record<SkillId, Exclude<GeneratedLessonStyle, 'auto'>> = {
  rhythm: 'epic_6_8',
  hand_independence: 'arpeggios',
  pedal_dynamics: 'pedal_voicing',
  velocity_agility: 'octaves_agility',
  sight_reading: 'polyrhythm_syncopation',
};

interface KeyInfo { name: string; title: string; tonic: number; scale: number[]; minor: boolean }
const KEYS: KeyInfo[] = [
  { name: 'D minor', title: 'Re Menor', tonic: 50, scale: [0, 2, 3, 5, 7, 8, 10], minor: true },
  { name: 'G minor', title: 'Sol Menor', tonic: 55, scale: [0, 2, 3, 5, 7, 8, 10], minor: true },
  { name: 'C minor', title: 'Do Menor', tonic: 48, scale: [0, 2, 3, 5, 7, 8, 10], minor: true },
  { name: 'E minor', title: 'Mi Menor', tonic: 52, scale: [0, 2, 3, 5, 7, 9, 10], minor: true },
  { name: 'A minor', title: 'La Menor', tonic: 57, scale: [0, 2, 3, 5, 7, 8, 10], minor: true },
  { name: 'F major', title: 'Fa Mayor', tonic: 53, scale: [0, 2, 4, 5, 7, 9, 11], minor: false },
];

export function pickTargetSkill(progress: StudentProgress): SkillId {
  return SKILLS.reduce((lowest, skill) => progress.skills[skill] < progress.skills[lowest] ? skill : lowest, SKILLS[0]);
}

function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function guideFor(score: ScoreData, style: Exclude<GeneratedLessonStyle, 'auto'>, skill: SkillId): LessonGuide {
  const styleText: Record<typeof style, string> = {
    epic_6_8: 'Impulso de galope en 6/8 y una melodía amplia que asciende hacia la cadencia.',
    arpeggios: 'Fluidez de arpegios quebrados y coordinación independiente entre las dos manos.',
    pedal_voicing: 'Voicing cálido y melodía cantabile; renueva el pedal justo después de cada nuevo bajo.',
    octaves_agility: 'Octavas ligeras, desplazamientos ágiles y escalas nítidas sobre un bajo firme.',
    polyrhythm_syncopation: 'Contratiempos claros en la derecha contra un pulso activo y estable en la izquierda.',
  };
  return {
    scoreId: score.id,
    subtitle: `Estudio personalizado en ${score.keySignature} a ${score.tempoBpm} BPM`,
    techniqueFocus: `${styleText[style]} Objetivo: ${skill.replaceAll('_', ' ')}.`,
    theoryNote: `La tonalidad es ${score.keySignature}, en compás ${score.timeSignature.numerator}/${score.timeSignature.denominator}, a ${score.tempoBpm} BPM. Sigue el bajo y reconoce cómo cada acorde conduce al siguiente.`,
    fingeringTip: 'Prepara los cambios de posición antes del salto y conserva una digitación cómoda y constante.',
    pedalTip: skill === 'pedal_dynamics' ? 'Cambia el pedal después de cada ataque armónico; escucha que el bajo nuevo quede limpio.' : 'Practica primero sin pedal y añádelo solo en los cambios armónicos, sin ocultar el pulso.',
    commonMistake: 'Aumentar la velocidad antes de equilibrar las voces y mantener un pulso regular.',
    steps: [
      'Lee la tonalidad y canta el motivo; estudia cada mano por separado a tempo cómodo.',
      'Practica dos compases en bucle y reúne las manos cuidando el balance y la subdivisión.',
      'Toca la pieza completa con la dinámica indicada; sube el tempo cuando las repeticiones sean limpias.',
    ],
    estimatedMinutes: 18,
  };
}

export function generateAdaptiveLesson(params: {
  progress: StudentProgress;
  style?: GeneratedLessonStyle;
  seed?: number;
  generationNumber?: number;
}): GeneratedLessonResult {
  const { progress } = params;
  const generationNumber = Math.max(1, Math.floor(params.generationNumber ?? 1));
  const seed = params.seed ?? Date.now();
  const random = makeRandom(seed ^ Math.imul(generationNumber, 0x9E3779B1));
  const targetSkill = pickTargetSkill(progress);
  const chosenStyle = !params.style || params.style === 'auto' ? STYLE_BY_SKILL[targetSkill] : params.style;
  const average = SKILLS.reduce((sum, skill) => sum + progress.skills[skill], 0) / SKILLS.length;
  const level = Math.min(3, Math.floor(average / 25));
  const difficulty = (2 + level) as ScoreData['difficulty'];
  const tempoBpm = Math.min(142, 96 + Math.round(average * 0.3) + Math.min(12, generationNumber - 1));
  const totalMeasures = Math.min(12, 8 + Math.floor(average / 25) + Math.min(2, Math.floor((generationNumber - 1) / 2)));
  const key = KEYS[(Math.floor(random() * KEYS.length) + generationNumber - 1) % KEYS.length];
  const titleNames: Record<typeof chosenStyle, string> = {
    epic_6_8: 'Tema Épico 6/8', arpeggios: 'Arpegios Fluidos', pedal_voicing: 'Balada de Voicing y Pedal',
    octaves_agility: 'Octavas y Agilidad', polyrhythm_syncopation: 'Síncopas y Polirritmia',
  };
  const title = `Estudio a Medida #${generationNumber} — ${titleNames[chosenStyle]} en ${key.title}`;
  const numerator = chosenStyle === 'epic_6_8' ? 6 : 4;
  const denominator = chosenStyle === 'epic_6_8' ? 8 : 4;
  const progression = key.minor ? [0, 5, 2, 6] : [0, 4, 5, 3];
  const measures = Array.from({ length: totalMeasures }, (_, measureIndex) => {
    const chordDegree = progression[measureIndex % progression.length];
    const root = key.tonic + key.scale[chordDegree];
    const third = key.scale[(chordDegree + 2) % key.scale.length] + (chordDegree + 2 >= 7 ? 12 : 0);
    const fifth = key.scale[(chordDegree + 4) % key.scale.length] + (chordDegree + 4 >= 7 ? 12 : 0);
    const notes: XmlNote[] = [];
    const randomShift = Math.floor(random() * 3);
    const beatsPerMeasure = numerator;

    if (chosenStyle === 'epic_6_8') {
      for (let beat = 0; beat < 6; beat++) {
        notes.push({ pitch: root - 24 + (beat % 3 === 0 ? 0 : beat % 3 === 1 ? 7 : 12), startBeat: beat * 0.5, durationBeats: 0.5, hand: 'left' });
        const degree = (measureIndex + beat + randomShift) % 7;
        notes.push({ pitch: key.tonic + 12 + key.scale[degree] + (beat > 3 ? 12 : 0), startBeat: beat * 0.5, durationBeats: 0.5, hand: 'right', velocityTarget: 82 });
      }
    } else {
      const rightCount = chosenStyle === 'arpeggios' || chosenStyle === 'octaves_agility' ? 8 : 8;
      for (let index = 0; index < rightCount; index++) {
        const startBeat = index * beatsPerMeasure / rightCount;
        const degreeIndex = (index + measureIndex + randomShift) % 7;
        const scalePitch = key.tonic + 12 + key.scale[degreeIndex];
        if (chosenStyle === 'arpeggios') {
          const chordTones = [root, root + third, root + fifth, root + 12];
          notes.push({ pitch: chordTones[(index + randomShift) % chordTones.length], startBeat, durationBeats: 0.45, hand: 'right' });
          notes.push({ pitch: root - 12 + chordTones[(index + 2) % chordTones.length] - root, startBeat, durationBeats: 0.45, hand: 'left' });
        } else if (chosenStyle === 'pedal_voicing') {
          notes.push({ pitch: scalePitch + (index % 4 === 3 ? 12 : 0), startBeat, durationBeats: 0.45, hand: 'right', velocityTarget: 92 });
          notes.push({ pitch: [root - 12, root - 5, root, root - 5][index % 4], startBeat, durationBeats: 0.8, hand: 'left', velocityTarget: 48 });
        } else if (chosenStyle === 'octaves_agility') {
          const pitch = scalePitch + (index % 4 < 2 ? 0 : 2);
          notes.push({ pitch, startBeat, durationBeats: 0.4, hand: 'right', velocityTarget: 82 });
          notes.push({ pitch: pitch + 12, startBeat, durationBeats: 0.4, hand: 'right', velocityTarget: 70 });
          notes.push({ pitch: root - 24 + (index % 4) * 7, startBeat, durationBeats: 0.8, hand: 'left' });
        } else {
          const offbeat = index % 2 === 0 ? 0.5 : 0;
          notes.push({ pitch: scalePitch, startBeat: Math.min(beatsPerMeasure - 0.25, startBeat + offbeat), durationBeats: 0.35, hand: 'right' });
          notes.push({ pitch: root - 24 + (index % 4 === 0 ? 0 : 7), startBeat, durationBeats: 0.75, hand: 'left' });
        }
      }
    }
    return { notes, dynamics: measureIndex < 2 ? 'mp' : measureIndex > totalMeasures - 3 ? 'f' : 'mf' };
  });
  const built = buildMusicXml(measures, { title, keySignature: key.name, timeSignature: { numerator, denominator }, tempoBpm });
  const score: ScoreData = {
    id: `gen-${generationNumber}-${chosenStyle}-${Math.abs(seed % 10000)}`,
    title,
    composer: 'Estudio original adaptativo',
    moduleId: 'generated',
    difficulty,
    estimatedPracticeTime: difficulty >= 4 || totalMeasures >= 11 ? '~30–45 min (2 sesiones)' : '~20–30 min (1–2 sesiones)',
    tempoBpm,
    timeSignature: { numerator, denominator },
    keySignature: key.name,
    musicXml: built.musicXml,
    expectedNotes: built.expectedNotes,
    totalMeasures,
    focusSkills: [targetSkill],
    description: `Estudio personalizado en ${key.title} para trabajar ${targetSkill.replaceAll('_', ' ')} mediante ${titleNames[chosenStyle].toLowerCase()}.`,
    tips: ['Mantén un pulso estable y escucha el equilibrio entre las dos manos.', `Trabaja a ${tempoBpm} BPM y renueva el pedal con cada cambio de armonía.`],
  };
  return { score, guide: guideFor(score, chosenStyle, targetSkill), chosenStyle, targetSkill };
}
