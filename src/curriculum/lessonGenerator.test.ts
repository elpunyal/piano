import { describe, expect, it } from 'vitest';
import { createInitialProgress } from '../core/teacher/PianoTeacherEngine';
import type { SkillId, StudentProgress } from '../types/music';
import { generateAdaptiveLesson, pickTargetSkill } from './lessonGenerator';

const skills: SkillId[] = ['sight_reading', 'rhythm', 'hand_independence', 'pedal_dynamics', 'velocity_agility'];

function progressWith(values: number[]): StudentProgress {
  const progress = createInitialProgress();
  skills.forEach((skill, index) => { progress.skills[skill] = values[index]; });
  return progress;
}

describe('adaptive lesson generator', () => {
  it('selects the lowest mastered skill', () => {
    const progress = progressWith([70, 40, 60, 30, 50]);
    expect(pickTargetSkill(progress)).toBe('pedal_dynamics');
  });

  it.each([
    ['rhythm', 'epic_6_8'],
    ['hand_independence', 'arpeggios'],
    ['pedal_dynamics', 'pedal_voicing'],
    ['velocity_agility', 'octaves_agility'],
    ['sight_reading', 'polyrhythm_syncopation'],
  ] as const)('maps weakest %s to %s in auto mode', (skill, expectedStyle) => {
    const values = skills.map((candidate) => candidate === skill ? 1 : 80);
    expect(generateAdaptiveLesson({ progress: progressWith(values), style: 'auto', seed: 11 }).chosenStyle).toBe(expectedStyle);
  });

  it.each(['epic_6_8', 'arpeggios', 'pedal_voicing', 'octaves_agility', 'polyrhythm_syncopation'] as const)(
    'creates a musical two-hand %s lesson with a matching Spanish guide', (style) => {
      const result = generateAdaptiveLesson({ progress: progressWith([50, 40, 60, 70, 55]), style, seed: 271, generationNumber: 3 });
      expect(result.score.musicXml).toContain('<score-partwise');
      expect(result.score.moduleId).toBe('generated');
      expect(result.score.totalMeasures).toBeGreaterThanOrEqual(8);
      expect(result.score.totalMeasures).toBeLessThanOrEqual(12);
      expect(result.score.expectedNotes.length).toBeGreaterThanOrEqual(32);
      expect(new Set(result.score.expectedNotes.map((note) => note.hand))).toEqual(new Set(['right', 'left']));
      expect(result.guide.scoreId).toBe(result.score.id);
      expect(result.guide.theoryNote).toContain(result.score.keySignature);
      expect(result.guide.techniqueFocus).toBeTruthy();
      expect(result.guide.steps).toHaveLength(3);
      expect(result.score.title).toContain('Estudio a Medida');
    },
  );

  it('varies pitch sequences deterministically across seeds and generation numbers', () => {
    const progress = progressWith([40, 50, 60, 70, 80]);
    const first = generateAdaptiveLesson({ progress, style: 'arpeggios', seed: 123, generationNumber: 1 });
    const same = generateAdaptiveLesson({ progress, style: 'arpeggios', seed: 123, generationNumber: 1 });
    const changedSeed = generateAdaptiveLesson({ progress, style: 'arpeggios', seed: 124, generationNumber: 1 });
    const changedNumber = generateAdaptiveLesson({ progress, style: 'arpeggios', seed: 123, generationNumber: 2 });
    const pitches = (result: typeof first) => result.score.expectedNotes.map((note) => note.pitch);
    expect(pitches(first)).toEqual(pitches(same));
    expect(pitches(first)).not.toEqual(pitches(changedSeed));
    expect(pitches(first)).not.toEqual(pitches(changedNumber));
  });

  it('raises difficulty and tempo for stronger students', () => {
    const rusty = generateAdaptiveLesson({ progress: progressWith([10, 10, 10, 10, 10]), seed: 4, generationNumber: 1 });
    const advanced = generateAdaptiveLesson({ progress: progressWith([95, 95, 95, 95, 95]), seed: 4, generationNumber: 1 });
    expect(advanced.score.difficulty).toBeGreaterThanOrEqual(rusty.score.difficulty);
    expect(advanced.score.tempoBpm).toBeGreaterThan(rusty.score.tempoBpm);
  });
});
