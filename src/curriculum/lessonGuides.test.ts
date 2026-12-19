import { describe, expect, it } from 'vitest';
import { ALL_SCORES } from './curriculumData';
import { buildDailyWorkout, getLessonGuide, LESSON_GUIDES } from './lessonGuides';
import { createInitialProgress } from '../core/teacher/PianoTeacherEngine';

describe('lesson guides and daily workout', () => {
  it('provides Spanish guides for every curriculum score and custom scores', () => {
    expect(Object.keys(LESSON_GUIDES)).toHaveLength(16);
    for (const score of ALL_SCORES) {
      const guide = getLessonGuide(score);
      expect(guide.steps).toHaveLength(3);
      expect(guide.techniqueFocus).toBeTruthy();
      expect(guide.theoryNote).toBeTruthy();
      expect(guide.fingeringTip).toBeTruthy();
      expect(guide.pedalTip).toBeTruthy();
      expect(guide.commonMistake).toBeTruthy();
    }
    const custom = { ...ALL_SCORES[0], id: 'custom-piece', title: 'Mi pieza' };
    expect(getLessonGuide(custom).scoreId).toBe('custom-piece');
  });
  it('matches the first four Course 1 guides to the new gradual musical progression', () => {
    const first = getLessonGuide(ALL_SCORES.find(({ id }) => id === 'c1-hanon-virtuoso')!);
    expect(first.subtitle).toContain('primer paseo');
    expect(first.fingeringTip).toContain('1–5');
    expect(first.pedalTip).toContain('sin pedal');
    const second = getLessonGuide(ALL_SCORES.find(({ id }) => id === 'c1-arpeggios-dm')!);
    expect(second.techniqueFocus).toContain('triadas quebradas');
    const third = getLessonGuide(ALL_SCORES.find(({ id }) => id === 'c1-polyphony-em')!);
    expect(third.techniqueFocus).toContain('dinámica');
    const fourth = getLessonGuide(ALL_SCORES.find(({ id }) => id === 'c1-syncopation-am')!);
    expect(fourth.techniqueFocus).toContain('síncopas');
    expect(fourth.techniqueFocus).toContain('octavas');
  });
  it('builds a 15-minute workout targeting the weakest skill', () => {
    const progress = createInitialProgress();
    progress.skills.pedal_dynamics = 5;
    const workout = buildDailyWorkout(progress, ALL_SCORES);
    expect(workout.totalMinutes).toBe(15);
    expect(workout.blocks.map((block) => block.minutes)).toEqual([3, 6, 6]);
    expect(workout.blocks[1].reason).toContain('pedal dynamics');
    expect(ALL_SCORES.find((score) => score.id === workout.blocks[1].scoreId)?.focusSkills).toContain('pedal_dynamics');
  });
});
