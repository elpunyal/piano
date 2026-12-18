import type {
  ExpectedNote,
  Hand,
  MeasureMetric,
  PedalEvent,
  PerformanceReport,
  PlayedNoteEvent,
  PracticeMode,
  ScoreData,
} from '../../types/music';

export class WaitModeTracker {
  private readonly steps: { measure: number; startBeat: number; pitches: number[] }[] = [];
  private index = 0;
  private hit = new Set<number>();

  constructor(
    expectedNotes: ExpectedNote[],
    handFilter: Hand,
    loopRange?: { startMeasure: number; endMeasure: number },
  ) {
    const filtered = expectedNotes
      .filter((note) =>
        (handFilter === 'both' || note.hand === handFilter || note.hand === 'both') &&
        (!loopRange || (note.measure >= loopRange.startMeasure && note.measure <= loopRange.endMeasure)),
      )
      .slice()
      .sort((a, b) => a.startBeat - b.startBeat);

    for (const note of filtered) {
      let step = this.steps[this.steps.length - 1];
      if (!step || Math.abs(step.startBeat - note.startBeat) > 0.01) {
        step = { measure: note.measure, startBeat: note.startBeat, pitches: [] };
        this.steps.push(step);
      }
      step.pitches.push(note.pitch);
    }
  }

  getCurrentStep(): { measure: number; startBeat: number; pitches: number[] } | null {
    const step = this.steps[this.index];
    return step ? { ...step, pitches: [...step.pitches] } : null;
  }

  handleNoteOn(pitch: number) {
    const totalSteps = this.steps.length;
    const current = this.steps[this.index];
    if (!current) {
      return { matched: false, stepCompleted: false, wrongPitch: false, finished: true, currentStepIndex: this.index, totalSteps };
    }
    const matched = current.pitches.includes(pitch);
    if (matched) this.hit.add(pitch);
    const stepCompleted = matched && current.pitches.every((expectedPitch) => this.hit.has(expectedPitch));
    if (stepCompleted) {
      this.index++;
      this.hit.clear();
    }
    return { matched, stepCompleted, wrongPitch: !matched, finished: this.index >= totalSteps, currentStepIndex: this.index, totalSteps };
  }
}

interface EvaluationParams {
  score: ScoreData;
  playedNotes: PlayedNoteEvent[];
  pedalEvents: PedalEvent[];
  mode: PracticeMode;
  tempoPercent: number;
  handFilter?: Hand;
  loopRange?: { startMeasure: number; endMeasure: number };
}

export function evaluatePerformance(params: EvaluationParams): PerformanceReport {
  const { score, playedNotes, pedalEvents, mode, tempoPercent } = params;
  const millisecondsPerBeat = 60_000 / (score.tempoBpm * tempoPercent / 100);
  const beatDurationMs = millisecondsPerBeat * 4 / score.timeSignature.denominator;
  const beatsPerMeasure = score.timeSignature.numerator * 4 / score.timeSignature.denominator;
  const expected = score.expectedNotes.filter((note) =>
    (!params.handFilter || params.handFilter === 'both' || note.hand === params.handFilter || note.hand === 'both') &&
    (!params.loopRange || (note.measure >= params.loopRange.startMeasure && note.measure <= params.loopRange.endMeasure)),
  );
  const measures = [...new Set(expected.map((note) => note.measure))].sort((a, b) => a - b);
  const metrics = new Map<number, MeasureMetric>(measures.map((measure) => [measure, {
    measure, pitchAccuracy: 0, timingErrorMsAvg: 0, timingTrend: 'steady', missedNotes: 0,
    extraNotes: 0, muddyPedalEvents: 0, rightHandVelocityAvg: 0, leftHandVelocityAvg: 0,
  }]));
  const usedPlayed = new Set<number>();
  const timingErrorsByMeasure = new Map<number, number[]>();
  const rightVelocitiesByMeasure = new Map<number, number[]>();
  const leftVelocitiesByMeasure = new Map<number, number[]>();
  const allTimingErrors: number[] = [];
  let matchedCount = 0;

  for (const note of expected) {
    const targetTimeMs = note.startBeat * beatDurationMs;
    let bestIndex = -1;
    let bestDistance = Infinity;
    playedNotes.forEach((played, index) => {
      if (usedPlayed.has(index) || played.pitch !== note.pitch) return;
      const distance = Math.abs(played.startTimeMs - targetTimeMs);
      if (distance < bestDistance) {
        bestIndex = index;
        bestDistance = distance;
      }
    });
    const tolerance = mode === 'wait' ? Math.max(500, beatDurationMs * 0.8) : Math.max(120, beatDurationMs * 0.18);
    const metric = metrics.get(note.measure)!;
    if (bestIndex < 0 || bestDistance > tolerance) {
      metric.missedNotes++;
      continue;
    }

    const played = playedNotes[bestIndex];
    usedPlayed.add(bestIndex);
    matchedCount++;
    const timingError = played.startTimeMs - targetTimeMs;
    allTimingErrors.push(timingError);
    const measureErrors = timingErrorsByMeasure.get(note.measure) ?? [];
    measureErrors.push(timingError);
    timingErrorsByMeasure.set(note.measure, measureErrors);
    const velocityByHand = note.hand === 'left' ? leftVelocitiesByMeasure : rightVelocitiesByMeasure;
    const velocities = velocityByHand.get(note.measure) ?? [];
    velocities.push(played.velocity);
    velocityByHand.set(note.measure, velocities);
  }

  const firstMeasure = measures[0] ?? 1;
  for (const [index, played] of playedNotes.entries()) {
    if (usedPlayed.has(index)) continue;
    const beat = played.startTimeMs / beatDurationMs;
    const measure = firstMeasure + Math.floor(beat / beatsPerMeasure);
    const metric = metrics.get(measure);
    if (metric) metric.extraNotes++;
  }

  for (const [measure, metric] of metrics) {
    const notesInMeasure = expected.filter((note) => note.measure === measure).length;
    metric.pitchAccuracy = notesInMeasure ? ((notesInMeasure - metric.missedNotes) / notesInMeasure) * 100 : 100;
    const measureErrors = timingErrorsByMeasure.get(measure) ?? [];
    metric.timingErrorMsAvg = mean(measureErrors);
    metric.timingTrend = metric.timingErrorMsAvg < -35 ? 'early' : metric.timingErrorMsAvg > 35 ? 'late' : 'steady';
    metric.rightHandVelocityAvg = mean(rightVelocitiesByMeasure.get(measure) ?? []);
    metric.leftHandVelocityAvg = mean(leftVelocitiesByMeasure.get(measure) ?? []);
  }

  const boundaries = new Set(expected.slice(1)
    .filter((note, index) => note.measure !== expected[index].measure)
    .map((note) => note.startBeat * beatDurationMs));
  const orderedPedalEvents = [...pedalEvents].sort((a, b) => a.timeMs - b.timeMs);
  for (const boundary of boundaries) {
    let down = false;
    for (const event of orderedPedalEvents) {
      if (event.timeMs >= boundary) break;
      down = event.down;
    }
    if (!down) continue;
    const nextMeasure = expected.find((note) => note.startBeat * beatDurationMs === boundary)?.measure;
    const metric = nextMeasure === undefined ? undefined : metrics.get(nextMeasure);
    if (metric) metric.muddyPedalEvents++;
  }

  const total = expected.length;
  const pitchAccuracy = total ? (matchedCount / total) * 100 : 100;
  const averageAbsoluteTimingError = mean(allTimingErrors.map(Math.abs));
  const rhythmAccuracy = allTimingErrors.length ? Math.max(0, 100 - averageAbsoluteTimingError / 10) : 0;
  const muddyCount = [...metrics.values()].reduce((sum, metric) => sum + metric.muddyPedalEvents, 0);
  const pedalClarity = Math.max(0, 100 - muddyCount * 20);
  const rightVelocities = [...rightVelocitiesByMeasure.values()].flat();
  const leftVelocities = [...leftVelocitiesByMeasure.values()].flat();
  const rightAverage = mean(rightVelocities);
  const leftAverage = mean(leftVelocities);
  const dynamicBalance = rightVelocities.length && leftVelocities.length
    ? Math.max(0, 100 - Math.abs(rightAverage - leftAverage) * 0.3)
    : 100;
  const overallScore = Math.round((pitchAccuracy + rhythmAccuracy + pedalClarity + dynamicBalance) / 4);
  const averageTimingError = mean(allTimingErrors);
  const summaryFlags: string[] = [];
  if (allTimingErrors.length && averageTimingError < -35) summaryFlags.push('rushing');
  if (allTimingErrors.length && averageTimingError > 35) summaryFlags.push('dragging');
  if (muddyCount) summaryFlags.push('muddy_pedal');
  if (leftVelocities.length && rightVelocities.length && leftAverage > rightAverage + 12) summaryFlags.push('left_hand_too_loud');
  if ([...metrics.values()].some((metric) => metric.missedNotes > 0 && expected.some((note) => note.measure === metric.measure && note.hand === 'left'))) {
    summaryFlags.push('missed_left_hand');
  }

  return {
    scoreId: score.id, mode, tempoPercent, timestamp: Date.now(), overallScore, pitchAccuracy,
    rhythmAccuracy: Math.round(rhythmAccuracy), pedalClarity, dynamicBalance,
    passed: overallScore >= 80 && pitchAccuracy >= 85, masteryDelta: overallScore >= 80 ? 1 : -1,
    measureMetrics: [...metrics.values()], summaryFlags,
  };
}

function mean(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}
