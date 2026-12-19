import type { ScoreData } from '../types/music';

export const COURSE_ESTIMATES: Record<string, Record<string, string>> = {
  'course-1-return': { 'c1-hanon-virtuoso': '~45 min (1–2 días)', 'c1-arpeggios-dm': '~1.5 h (2–3 días)', 'c1-polyphony-em': '~2 h (3–4 días)', 'c1-syncopation-am': '~2.5 h (4–5 días)' },
  'course-2-epic': { 'c2-corsair-main': '~2.5–3 h (4–5 días)', 'c2-storm-arpeggios': '~3 h (4–6 días)', 'c2-cinema-ballad': '~2.5–3 h (4–5 días)', 'c2-epic-octaves': '~3–3.5 h (5–6 días)' },
  'course-3-classical': { 'c3-bach-prelude': '~3–4 h (5–7 días)', 'c3-chopin-nocturne': '~3–3.5 h (5–6 días)', 'c3-beethoven-storm': '~3.5–4 h (6–7 días)', 'c3-concert-waltz': '~4 h (6–7 días)' },
  'course-4-virtuoso': { 'c4-polyrhythm-3-2': '~4–5 h (7–10 días)', 'c4-modern-voicings': '~4 h (7–8 días)', 'c4-double-thirds': '~4–5 h (7–9 días)', 'c4-concert-fantasy': '~5 h (8–10 días)' },
};

export function getEstimatedPracticeTime(score: ScoreData): string {
  if (score.estimatedPracticeTime) return score.estimatedPracticeTime;
  if (score.moduleId === 'generated') return score.difficulty >= 4 || score.totalMeasures >= 11 ? '~30–45 min (2 sesiones)' : '~20–30 min (1–2 sesiones)';
  const estimate = COURSE_ESTIMATES[score.moduleId]?.[score.id];
  if (estimate) return estimate;
  if (score.difficulty >= 5 || score.totalMeasures >= 12) return '~3–4 h (5–7 días)';
  if (score.difficulty >= 4 || score.totalMeasures >= 10) return '~2–3 h (4–5 días)';
  return '~1–2 h (2–3 días)';
}
