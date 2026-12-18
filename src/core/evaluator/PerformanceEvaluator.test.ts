import { describe, expect, it } from 'vitest';
import { WaitModeTracker, evaluatePerformance } from './PerformanceEvaluator';
import type { ExpectedNote, PlayedNoteEvent, ScoreData } from '../../types/music';

const notes: ExpectedNote[] = [
  { id: 'a', pitch: 60, startBeat: 0, durationBeats: 1, measure: 1, hand: 'right' },
  { id: 'b', pitch: 64, startBeat: 0.005, durationBeats: 1, measure: 1, hand: 'right' },
  { id: 'c', pitch: 48, startBeat: 1, durationBeats: 1, measure: 1, hand: 'left' },
];
const score = {
  id: 's', tempoBpm: 120, timeSignature: { numerator: 4, denominator: 4 },
  expectedNotes: notes, totalMeasures: 1,
} as ScoreData;
const played = (pitch: number, velocity: number, startTimeMs: number, handEstimate: 'left' | 'right'): PlayedNoteEvent => ({
  pitch, velocity, startTimeMs, pedalDownAtStart: false, handEstimate,
});

describe('performance evaluator', () => {
  it('waits for all chord pitches and filters hand', () => {
    const tracker = new WaitModeTracker(notes, 'right');
    expect(tracker.getCurrentStep()?.pitches).toEqual([60, 64]);
    expect(tracker.handleNoteOn(60).stepCompleted).toBe(false);
    expect(tracker.handleNoteOn(64).stepCompleted).toBe(true);
    expect(tracker.getCurrentStep()).toBeNull();
  });

  it('reports pitch, timing, dynamics and measures', () => {
    const report = evaluatePerformance({
      score, playedNotes: [played(60, 90, 0, 'right'), played(64, 90, 0, 'right')],
      pedalEvents: [], mode: 'tempo', tempoPercent: 100,
    });
    expect(report.measureMetrics[0].missedNotes).toBe(1);
    expect(report.pitchAccuracy).toBeCloseTo(66.67, 1);
    expect(report.scoreId).toBe('s');
  });

  it('uses actual played hand velocities for dynamic balance and flags a louder left hand', () => {
    const twoHands: ScoreData = { ...score, expectedNotes: [
      { ...notes[0], startBeat: 0 }, { ...notes[2], startBeat: 1 },
    ] };
    const report = evaluatePerformance({
      score: twoHands,
      playedNotes: [played(60, 55, 0, 'right'), played(48, 100, 500, 'left')],
      pedalEvents: [], mode: 'tempo', tempoPercent: 100,
    });
    expect(report.measureMetrics[0].rightHandVelocityAvg).toBe(55);
    expect(report.measureMetrics[0].leftHandVelocityAvg).toBe(100);
    expect(report.dynamicBalance).toBeLessThan(100);
    expect(report.summaryFlags).toContain('left_hand_too_loud');
  });

  it('counts sustain held across a barline as muddy, but not when lifted before it', () => {
    const twoBars: ScoreData = { ...score, totalMeasures: 2, expectedNotes: [
      { ...notes[0], startBeat: 0, measure: 1 },
      { ...notes[0], id: 'next', pitch: 62, startBeat: 4, measure: 2 },
    ] };
    const common = { score: twoBars, playedNotes: [played(60, 80, 0, 'right'), played(62, 80, 2000, 'right')], mode: 'tempo' as const, tempoPercent: 100 };
    const held = evaluatePerformance({ ...common, pedalEvents: [{ timeMs: 100, down: true, value: 127 }] });
    expect(held.measureMetrics.reduce((count, metric) => count + metric.muddyPedalEvents, 0)).toBeGreaterThan(0);
    expect(held.summaryFlags).toContain('muddy_pedal');
    const lifted = evaluatePerformance({ ...common, pedalEvents: [
      { timeMs: 100, down: true, value: 127 }, { timeMs: 1900, down: false, value: 0 },
    ] });
    expect(lifted.measureMetrics.reduce((count, metric) => count + metric.muddyPedalEvents, 0)).toBe(0);
  });

  it('computes timing error separately for each measure', () => {
    const twoBars: ScoreData = { ...score, totalMeasures: 2, expectedNotes: [
      { ...notes[0], startBeat: 0, measure: 1 },
      { ...notes[0], id: 'next', pitch: 62, startBeat: 4, measure: 2 },
    ] };
    const report = evaluatePerformance({
      score: twoBars, playedNotes: [played(60, 80, -60, 'right'), played(62, 80, 2000, 'right')],
      pedalEvents: [], mode: 'tempo', tempoPercent: 100,
    });
    expect(report.measureMetrics[0].timingErrorMsAvg).toBe(-60);
    expect(report.measureMetrics[0].timingTrend).toBe('early');
    expect(report.measureMetrics[1].timingErrorMsAvg).toBe(0);
    expect(report.measureMetrics[1].timingTrend).toBe('steady');
  });
});
