import type { ScoreData, SkillId, StudentProgress, PracticeMode } from '../types/music';
import { ALL_SCORES, COURSES } from './curriculumData';

export interface LessonGuide {
  scoreId: string; subtitle: string; techniqueFocus: string; theoryNote: string; fingeringTip: string;
  pedalTip: string; commonMistake: string; steps: [string, string, string]; estimatedMinutes: number;
}
const skillCopy: Record<SkillId, string> = {
  sight_reading: 'Anticipa grupos y reconoce la dirección de cada voz antes de ejecutar.',
  rhythm: 'Subdivide de forma constante; conserva el pulso aunque los acentos se desplacen.',
  hand_independence: 'Escucha y proyecta cada voz por separado antes de coordinar ambas manos.',
  pedal_dynamics: 'Conduce la armonía con cambios de pedal limpios y una jerarquía dinámica clara.',
  velocity_agility: 'Mantén dedos próximos a las teclas, muñeca flexible y ataque uniforme.',
};
function makeGuide(score: ScoreData): LessonGuide {
  const skill = score.focusSkills[0] ?? 'sight_reading';
  const isEpic = score.id.includes('corsair') || score.id.includes('storm') || score.id.includes('epic');
  const isPoly = score.id.includes('polyphony') || score.id.includes('bach') || score.id.includes('polyrhythm');
  const isWide = score.id.includes('arpeggio') || score.id.includes('nocturne') || score.id.includes('ballad') || score.id.includes('fantasy');
  return {
    scoreId: score.id,
    subtitle: `Estudio de concierto: ${score.title}`,
    techniqueFocus: `${skillCopy[skill]} ${isEpic ? 'Construye el arco desde el impulso inicial hasta una llegada heroica.' : isPoly ? 'Mantén la independencia de articulación y el fraseo de cada línea.' : 'Prioriza la economía del gesto y la calidad del sonido antes de aumentar velocidad.'}`,
    theoryNote: `En ${score.keySignature}, compás ${score.timeSignature.numerator}/${score.timeSignature.denominator}, identifica la función del bajo y las notas de tensión de cada frase; agrupa los cambios armónicos antes de estudiar el detalle.` ,
    fingeringTip: isWide ? 'Marca los cruces de pulgar y los aterrizajes de salto; prepara la posición de destino mientras suena la nota anterior.' : isPoly ? 'Asigna digitación independiente a cada voz y articula el motivo imitativo con el mismo dibujo de dedos al cambiar de registro.' : 'Respeta la digitación anotada, cambia de posición con anticipación y deja la muñeca suelta en los grupos rápidos.',
    pedalTip: score.focusSkills.includes('pedal_dynamics') ? 'Usa pedal sincopado: libera justo antes del nuevo bajo y vuelve a bajar después del ataque; prueba primero sin pedal.' : 'No cubras semicorcheas ni contrapunto con resonancia: practica seco y añade pedal solo en llegadas armónicas señaladas.',
    commonMistake: isEpic ? 'Acentuar cada nota del galope y endurecer el brazo; el impulso debe viajar hacia el tiempo fuerte.' : 'Perseguir el tempo sacrificando igualdad, claridad de voces o relajación en el punto de cruce.',
    steps: [
      'Analiza tonalidad, bajo y puntos de llegada; marca el pulso y practica cada mano por separado al 50–60% del tempo.',
      'Trabaja dos compases en bucle: primero ritmo y articulación, después reúne las manos y corrige el balance sin pedal.',
      'Une la sección completa; añade dinámica y pedal solo con precisión, y aumenta 4–6 BPM tras dos repeticiones limpias.',
    ],
    estimatedMinutes: 18,
  };
}
export const LESSON_GUIDES: Record<string, LessonGuide> = Object.fromEntries(ALL_SCORES.map((score) => [score.id, makeGuide(score)]));
export function getLessonGuide(score: ScoreData): LessonGuide { return LESSON_GUIDES[score.id] ?? makeGuide(score); }

export interface DailyWorkoutBlock {
  phase: 'warmup' | 'focus' | 'repertoire'; title: string; minutes: number; reason: string;
  scoreId: string; recommendedMode: PracticeMode; recommendedTempoPercent: number;
}
const SKILLS: SkillId[] = ['sight_reading', 'rhythm', 'hand_independence', 'pedal_dynamics', 'velocity_agility'];
export function buildDailyWorkout(progress: StudentProgress, allScores: ScoreData[]): { headline: string; totalMinutes: number; blocks: DailyWorkoutBlock[] } {
  const courseOneFour = new Set(COURSES.filter((course) => course.order === 1 || course.order === 4).flatMap((course) => course.scoreIds));
  const warmup = allScores.find((score) => courseOneFour.has(score.id) && score.focusSkills.includes('velocity_agility')) ?? allScores[0];
  const weakest = SKILLS.reduce((low, skill) => progress.skills[skill] < progress.skills[low] ? skill : low, SKILLS[0]);
  const focus = allScores.find((score) => score.focusSkills.includes(weakest)) ?? warmup;
  const courseRepertoire = COURSES.flatMap((course) => course.scoreIds).filter((id) => !courseOneFour.has(id));
  const repertoire = allScores.find((score) => courseRepertoire.includes(score.id) && !progress.completedScoreIds.includes(score.id) && score.id !== warmup?.id && score.id !== focus?.id)
    ?? allScores.find((score) => !progress.completedScoreIds.includes(score.id) && score.id !== warmup?.id && score.id !== focus?.id)
    ?? allScores.find((score) => !progress.completedScoreIds.includes(score.id)) ?? focus;
  const blocks: DailyWorkoutBlock[] = [
    { phase: 'warmup', title: 'Activación técnica', minutes: 3, reason: 'Activa agilidad y coordinación con material de los cursos 1 y 4.', scoreId: warmup?.id ?? '', recommendedMode: 'tempo', recommendedTempoPercent: 60 },
    { phase: 'focus', title: 'Entrena tu punto más débil', minutes: 6, reason: `Hoy reforzamos ${weakest.replaceAll('_', ' ')} (${progress.skills[weakest]}%).`, scoreId: focus?.id ?? '', recommendedMode: 'wait', recommendedTempoPercent: 60 },
    { phase: 'repertoire', title: 'Avanza en el repertorio', minutes: 6, reason: 'Continúa con la siguiente lección de curso aún no completada.', scoreId: repertoire?.id ?? '', recommendedMode: 'tempo', recommendedTempoPercent: 65 },
  ];
  return { headline: `Tu clase de hoy: recupera confianza en ${weakest.replaceAll('_', ' ')}.`, totalMinutes: blocks.reduce((sum, block) => sum + block.minutes, 0), blocks };
}
