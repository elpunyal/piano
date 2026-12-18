import type { ScoreData, SkillId, StudentProgress, PracticeMode } from '../types/music';
import { ALL_SCORES } from './curriculumData';

export interface LessonGuide {
  scoreId: string; subtitle: string; techniqueFocus: string; theoryNote: string; fingeringTip: string;
  pedalTip: string; commonMistake: string; steps: [string, string, string]; estimatedMinutes: number;
}

const skillCopy: Record<SkillId, string> = {
  sight_reading: 'Lee grupos pequeños antes de tocar y reconoce la dirección de la frase.',
  rhythm: 'Siente el pulso subdividido y conserva el movimiento aunque haya síncopas.',
  hand_independence: 'Escucha cada mano por separado y después vuelve a unirlas con calma.',
  pedal_dynamics: 'Cambia el pedal junto con la armonía y deja respirar la melodía.',
  velocity_agility: 'Busca dedos ligeros, cercanos a las teclas y con ataque uniforme.',
};

function makeGuide(score: ScoreData): LessonGuide {
  const skill = score.focusSkills[0] ?? 'sight_reading';
  return {
    scoreId: score.id,
    subtitle: `Una vuelta consciente a ${score.title}`,
    techniqueFocus: skillCopy[skill],
    theoryNote: `La tonalidad de ${score.keySignature} y el compás ${score.timeSignature.numerator}/${score.timeSignature.denominator} dan forma al carácter de esta pieza.`,
    fingeringTip: 'Mantén la mano relajada y prepara el siguiente dedo antes de que lo necesites; respeta las digitaciones indicadas.',
    pedalTip: skill === 'pedal_dynamics' ? 'Renueva el pedal al cambiar la armonía para evitar que se mezclen los bajos.' : 'Practica primero sin pedal; añádelo solo si aclara la resonancia.',
    commonMistake: 'Acelerar en los pasajes familiares y tensar la muñeca al llegar a un cambio.',
    steps: ['Toca cada mano por separado a tempo cómodo y nombra el pulso.', 'Une dos compases, escuchando el balance y anticipando los cambios.', 'Repite la frase completa; sube el tempo solo si suena libre y estable.'],
    estimatedMinutes: 12,
  };
}

export const LESSON_GUIDES: Record<string, LessonGuide> = Object.fromEntries(ALL_SCORES.map((score) => [score.id, makeGuide(score)]));

export function getLessonGuide(score: ScoreData): LessonGuide {
  return LESSON_GUIDES[score.id] ?? makeGuide(score);
}

export interface DailyWorkoutBlock {
  phase: 'warmup' | 'focus' | 'repertoire'; title: string; minutes: number; reason: string;
  scoreId: string; recommendedMode: PracticeMode; recommendedTempoPercent: number;
}

const SKILLS: SkillId[] = ['sight_reading', 'rhythm', 'hand_independence', 'pedal_dynamics', 'velocity_agility'];

export function buildDailyWorkout(progress: StudentProgress, allScores: ScoreData[]): { headline: string; totalMinutes: number; blocks: DailyWorkoutBlock[] } {
  const weakest = SKILLS.reduce((low, skill) => progress.skills[skill] < progress.skills[low] ? skill : low, SKILLS[0]);
  const warmup = allScores.find((score) => score.id === 'm1-hanon-agile') ?? allScores[0];
  const focus = allScores.find((score) => score.focusSkills.includes(weakest)) ?? warmup;
  const repertoire = allScores.find((score) => !progress.completedScoreIds.includes(score.id) && score.id !== warmup?.id && score.id !== focus?.id)
    ?? allScores.find((score) => !progress.completedScoreIds.includes(score.id)) ?? focus;
  const blocks: DailyWorkoutBlock[] = [
    { phase: 'warmup', title: 'Despertar las manos', minutes: 3, reason: 'Activa los dedos con un patrón breve y cómodo.', scoreId: warmup?.id ?? '', recommendedMode: 'tempo', recommendedTempoPercent: 70 },
    { phase: 'focus', title: 'Entrena tu punto más débil', minutes: 6, reason: `Hoy reforzamos ${weakest.replaceAll('_', ' ')} (${progress.skills[weakest]}%).`, scoreId: focus?.id ?? '', recommendedMode: 'wait', recommendedTempoPercent: 70 },
    { phase: 'repertoire', title: 'Un paso más allá', minutes: 6, reason: 'Avanza hacia una pieza aún no completada.', scoreId: repertoire?.id ?? '', recommendedMode: 'tempo', recommendedTempoPercent: 75 },
  ];
  return { headline: `Tu clase de hoy: recupera confianza en ${weakest.replaceAll('_', ' ')}.`, totalMinutes: blocks.reduce((sum, block) => sum + block.minutes, 0), blocks };
}
