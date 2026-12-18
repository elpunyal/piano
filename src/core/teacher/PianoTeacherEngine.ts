import type { PerformanceReport, ScoreData, SkillId, StudentProgress, TeacherChatMessage, TeacherDiagnosis } from '../../types/music';
const skillIds: SkillId[] = ['sight_reading', 'rhythm', 'hand_independence', 'pedal_dynamics', 'velocity_agility'];

export function createInitialProgress(): StudentProgress {
  return {
    diagnosticCompleted: false,
    currentLevelLabel: 'Intermedio Oxidado',
    skills: { sight_reading: 20, rhythm: 20, hand_independence: 20, pedal_dynamics: 20, velocity_agility: 20 },
    completedScoreIds: [], scoreBestResults: {}, recentReports: [], practiceStreakDays: 0,
    totalPracticeMinutes: 0, activeGoal: 'Recuperar fluidez y superar tu nivel anterior',
  };
}

export function applyPerformanceToProgress(progress: StudentProgress, report: PerformanceReport, score: ScoreData): StudentProgress {
  const skills = { ...progress.skills };
  for (const skill of score.focusSkills) skills[skill] = Math.round(skills[skill] * 0.7 + report.overallScore * 0.3);
  skills.rhythm = Math.round(skills.rhythm * 0.8 + report.rhythmAccuracy * 0.2);
  skills.pedal_dynamics = Math.round(skills.pedal_dynamics * 0.8 + report.pedalClarity * 0.2);
  skills.velocity_agility = Math.round(skills.velocity_agility * 0.8 + report.dynamicBalance * 0.2);
  const completedScoreIds = report.passed && !progress.completedScoreIds.includes(score.id)
    ? [...progress.completedScoreIds, score.id] : progress.completedScoreIds;
  const average = skillIds.reduce((total, skill) => total + skills[skill], 0) / skillIds.length;
  const currentLevelLabel = average < 35 ? 'Intermedio Oxidado' : average < 55 ? 'Recuperando Fluidez'
    : average < 72 ? 'Nivel Intermedio Sólido' : average < 88 ? 'Intermedio Avanzado' : 'Avanzado';
  return {
    ...progress, skills, completedScoreIds,
    scoreBestResults: { ...progress.scoreBestResults, [score.id]: Math.max(progress.scoreBestResults[score.id] ?? 0, report.overallScore) },
    recentReports: [...progress.recentReports, report].slice(-20), currentLevelLabel,
    diagnosticCompleted: progress.diagnosticCompleted || (score.moduleId === 'diagnostic' && completedScoreIds.filter((id) => id.startsWith('diag-')).length >= 4),
  };
}

export function generateLocalDiagnosis(report: PerformanceReport, score: ScoreData, progress: StudentProgress, allScores: ScoreData[] = []): TeacherDiagnosis {
  const issuesByMeasure = report.measureMetrics
    .filter((metric) => metric.pitchAccuracy < 90 || Math.abs(metric.timingErrorMsAvg) > 80 || metric.muddyPedalEvents || metric.leftHandVelocityAvg > metric.rightHandVelocityAvg + 15)
    .map((metric) => {
      const reasons: string[] = [];
      if (metric.missedNotes) reasons.push(`${metric.missedNotes} notas omitidas`);
      if (Math.abs(metric.timingErrorMsAvg) > 80) reasons.push(`te ${metric.timingTrend === 'early' ? 'adelantaste' : 'atrasaste'} ${Math.round(Math.abs(metric.timingErrorMsAvg))} ms`);
      if (metric.muddyPedalEvents) reasons.push('el pedal ensució el cambio armónico');
      if (metric.leftHandVelocityAvg > metric.rightHandVelocityAvg + 15) reasons.push('la mano izquierda tapó la melodía');
      return {
        measure: metric.measure, issue: `Compás ${metric.measure}: ${reasons.join('; ') || 'bajó la precisión'}.`,
        fix: 'Aislá esa mano; tocá cada nota con dedos curvos, luego reuní las manos a tempo lento.',
        drillSuggestion: 'Repetí el compás cinco veces con metrónomo; levantá el pedal justo al cambiar el acorde.',
      };
    });
  const next = allScores.find((candidate) => !progress.completedScoreIds.includes(candidate.id) && candidate.moduleId === score.moduleId)
    || allScores.find((candidate) => !progress.completedScoreIds.includes(candidate.id));
  return {
    headline: report.overallScore < 80 ? 'Vamos a reconstruir la fluidez' : 'Buen avance: consolidemos este nivel',
    overallAssessment: `Tu precisión fue ${Math.round(report.overallScore)}%. ${issuesByMeasure.length ? 'Hay puntos concretos para trabajar;' : 'Se nota una base sólida.'}`,
    strengths: score.focusSkills.filter((skill) => progress.skills[skill] >= 60).map((skill) => `Buen progreso en ${skill.replace('_', ' ')}.`),
    issuesByMeasure, nextRecommendedScoreId: report.overallScore < 80 ? score.id : next?.id ?? 'wait',
    recommendedTempoPercent: report.overallScore < 80 ? Math.max(50, report.tempoPercent - 15) : report.overallScore >= 90 ? Math.min(120, report.tempoPercent + 5) : report.tempoPercent,
    recommendedMode: report.overallScore < 80 ? 'wait' : report.mode,
    encouragement: 'Ya construiste este nivel antes; con práctica consciente vas a recuperarlo y superarlo.', source: 'local',
  };
}
export async function requestTeacherDiagnosis(report: PerformanceReport, score: ScoreData, progress: StudentProgress, allScores: ScoreData[] = []): Promise<TeacherDiagnosis> {
  const localDiagnosis = generateLocalDiagnosis(report, score, progress, allScores);
  try {
    const response = await fetch('/api/teacher/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ report, score, progress, localDiagnosis }),
    });
    if (!response.ok) throw new Error('offline');
    const data = await response.json();
    const diagnosis = (data.diagnosis ?? data) as TeacherDiagnosis;
    return { ...diagnosis, source: data.source ?? diagnosis.source ?? 'llm' };
  } catch {
    return localDiagnosis;
  }
}

export async function sendTeacherChat(
  message: string,
  progress: StudentProgress,
  context?: { history?: TeacherChatMessage[]; currentScore?: ScoreData | null; lastReport?: PerformanceReport | null },
): Promise<string> {
  try {
    const response = await fetch('/api/teacher/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message, progress, ...context }),
    });
    if (!response.ok) throw new Error('offline');
    const data = await response.json();
    return data.reply ?? data.message ?? '¡Sigamos practicando!';
  } catch {
    const advice = message.toLowerCase().includes('rápido')
      ? 'ganar velocidad: primero buscá precisión a tempo lento'
      : 'recuperar fluidez: practicá en bloques cortos y escuchá el equilibrio entre manos';
    return `¡Claro! Para ${advice}. Tu nivel actual es ${progress.currentLevelLabel}; cada sesión suma.`;
  }
}
