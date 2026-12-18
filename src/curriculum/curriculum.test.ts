import { describe, expect, it } from 'vitest';
import { ALL_SCORES, COURSES, CURRICULUM_MODULES } from './curriculumData';

describe('curriculum', () => {
  it('provides four structured courses and sixteen synchronized intermediate scores', () => {
    expect(COURSES).toHaveLength(4);
    expect(CURRICULUM_MODULES).toEqual(COURSES.map(({ id, title, description, scoreIds }) => ({ id, title, description, scoreIds })));
    expect(ALL_SCORES).toHaveLength(16);
    expect(COURSES.reduce((total, course) => total + course.scoreIds.length, 0)).toBe(16);
    for (const score of ALL_SCORES) {
      const document = new DOMParser().parseFromString(score.musicXml, 'application/xml');
      expect(document.querySelector('parsererror')).toBeNull();
      expect(document.querySelectorAll('score-partwise part measure')).toHaveLength(score.totalMeasures);
      expect(score.totalMeasures).toBeGreaterThanOrEqual(8);
      expect(score.totalMeasures).toBeLessThanOrEqual(12);
      expect(score.expectedNotes.length).toBeGreaterThanOrEqual(32);
      expect(score.expectedNotes.some((note) => note.hand === 'right')).toBe(true);
      expect(score.expectedNotes.some((note) => note.hand === 'left')).toBe(true);
      expect([2, 3, 4, 5]).toContain(score.difficulty);
    }
  });
  it('gives all sixteen scores distinct pitch sequences', () => {
    const sequences = ALL_SCORES.map((score) => score.expectedNotes.map((note) => note.pitch).join(','));
    expect(new Set(sequences).size).toBe(16);
  });
});
