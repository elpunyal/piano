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
  const courseOneGuides: Record<string, Pick<LessonGuide, 'subtitle' | 'techniqueFocus' | 'theoryNote' | 'fingeringTip' | 'pedalTip' | 'commonMistake' | 'steps'>> = {
    'c1-hanon-virtuoso': { subtitle: 'Un primer paseo musical por las teclas blancas', techniqueFocus: 'Recupera la confianza con cinco dedos relajados, negras claras y pequeñas parejas de corcheas en Do mayor.', theoryNote: 'Do mayor usa solo teclas blancas; reconoce Do, Sol, La y Fa en el bajo sin cambiar de posición.', fingeringTip: 'Sigue los números 1–5 tal como aparecen y mantén la mano cerca de las teclas; no hay cruces ni saltos.', pedalTip: 'De momento, disfruta el sonido limpio sin pedal.', commonMistake: 'Acelerar las corcheas o apretar la mano; deja que cada nota respire.', steps: ['Toca la melodía con la derecha, nombrando las notas y contando cuatro pulsos tranquilos.', 'Añade el bajo por separado: una nota larga cada dos pulsos; después reúne las manos sin prisa.', 'Repite una frase cómoda y escucha el contorno; mantén 76 BPM y para antes de que aparezca tensión.'] },
    'c1-arpeggios-dm': { subtitle: 'Melodía sencilla sobre acordes que respiran', techniqueFocus: 'Coordina una melodía de negras y corcheas con triadas quebradas suaves en la izquierda.', theoryNote: 'En Do mayor, escucha cómo Do, Sol, La menor y Fa dan color al mismo conjunto de teclas blancas.', fingeringTip: 'Conserva una posición cómoda y prepara cada nota de la triada antes de tocarla; no fuerces cruces.', pedalTip: 'Practica primero sin pedal; si lo usas, cámbialo con cada armonía.', commonMistake: 'Dejar que el arpegio tape la melodía; la derecha debe cantar por encima.', steps: ['Estudia la melodía a 86 BPM y cuenta en voz alta las parejas de corcheas.', 'Toca las notas largas y quebradas de la izquierda, sintiendo el cambio armónico.', 'Une ambas manos con dinámica suave y aumenta solo cuando el pulso sea cómodo.'] },
    'c1-polyphony-em': { subtitle: 'Un puente de fraseo, matices y escucha', techniqueFocus: 'Da forma a frases coordinadas con corcheas, balance entre voces y cambios de dinámica.', theoryNote: 'El centro de Sol mayor añade Fa sostenido; observa la armadura y escucha la llegada de cada bajo.', fingeringTip: 'Agrupa las corcheas por frase y prepara el siguiente motivo sin levantar la mano de más.', pedalTip: 'Prueba sin pedal y renueva suavemente en las llegadas armónicas señaladas por el fraseo.', commonMistake: 'Tocar todas las frases con el mismo volumen o pedal continuo; deja espacio entre ideas.', steps: ['Canta cada motivo y marca las respiraciones y los matices.', 'Practica las manos por separado y después equilibra melodía y acompañamiento.', 'Añade pedal solo en las llegadas, manteniendo el pulso a 96 BPM.'] },
    'c1-syncopation-am': { subtitle: 'La energía llega al final del curso', techniqueFocus: 'Integra agilidad, síncopas y octavas como culminación gradual del trabajo anterior.', theoryNote: 'En La menor, sigue el pulso mientras las síncopas desplazan los acentos; siente también el apoyo de las octavas.', fingeringTip: 'Prepara los cambios de posición y aterriza las octavas con muñeca flexible, sin golpear.', pedalTip: 'Mantén el pedal breve y limpio; prioriza la claridad rítmica en las síncopas.', commonMistake: 'Forzar el tempo final antes de dominar el patrón; busca igualdad y ligereza.', steps: ['Asegura primero el patrón rítmico a tempo moderado y cuenta las subdivisiones.', 'Practica saltos y octavas por separado, después une las manos a 108 BPM.', 'Aumenta la energía sin perder relajación; conserva el pulso y la claridad hasta el final.'] },
  };
  const courseOne = courseOneGuides[score.id];
  const skill = score.focusSkills[0] ?? 'sight_reading';
  const isEpic = score.id.includes('corsair') || score.id.includes('storm') || score.id.includes('epic');
  const isPoly = score.id.includes('polyphony') || score.id.includes('bach') || score.id.includes('polyrhythm');
  const isWide = score.id.includes('arpeggio') || score.id.includes('nocturne') || score.id.includes('ballad') || score.id.includes('fantasy');
  return {
    scoreId: score.id,
    subtitle: courseOne?.subtitle ?? `Estudio de concierto: ${score.title}`,
    techniqueFocus: courseOne?.techniqueFocus ?? `${skillCopy[skill]} ${isEpic ? 'Construye el arco desde el impulso inicial hasta una llegada heroica.' : isPoly ? 'Mantén la independencia de articulación y el fraseo de cada línea.' : 'Prioriza la economía del gesto y la calidad del sonido antes de aumentar velocidad.'}`,
    theoryNote: courseOne?.theoryNote ?? `En ${score.keySignature}, compás ${score.timeSignature.numerator}/${score.timeSignature.denominator}, identifica la función del bajo y las notas de tensión de cada frase; agrupa los cambios armónicos antes de estudiar el detalle.` ,
    fingeringTip: courseOne?.fingeringTip ?? (isWide ? 'Marca los cruces de pulgar y los aterrizajes de salto; prepara la posición de destino mientras suena la nota anterior.' : isPoly ? 'Asigna digitación independiente a cada voz y articula el motivo imitativo con el mismo dibujo de dedos al cambiar de registro.' : 'Respeta la digitación anotada, cambia de posición con anticipación y deja la muñeca suelta en los grupos rápidos.'),
    pedalTip: courseOne?.pedalTip ?? (score.focusSkills.includes('pedal_dynamics') ? 'Usa pedal sincopado: libera justo antes del nuevo bajo y vuelve a bajar después del ataque; prueba primero sin pedal.' : 'No cubras semicorcheas ni contrapunto con resonancia: practica seco y añade pedal solo en llegadas armónicas señaladas.'),
    commonMistake: courseOne?.commonMistake ?? (isEpic ? 'Acentuar cada nota del galope y endurecer el brazo; el impulso debe viajar hacia el tiempo fuerte.' : 'Perseguir el tempo sacrificando igualdad, claridad de voces o relajación en el punto de cruce.'),
    steps: courseOne?.steps ?? [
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
