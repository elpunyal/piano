import { describe, expect, it } from 'vitest';
import { ALL_SCORES, CURRICULUM_MODULES } from './curriculumData';

describe('curriculum', () => {
  it('provides diagnostic and four progressive modules with valid synchronized MusicXML', () => {
    expect(CURRICULUM_MODULES).toHaveLength(5);
    expect(ALL_SCORES).toHaveLength(14);
    for (const score of ALL_SCORES) {
      const document = new DOMParser().parseFromString(score.musicXml, 'application/xml');
      expect(document.querySelector('parsererror')).toBeNull();
      expect(document.querySelector('score-partwise part measure')).not.toBeNull();
      expect(score.expectedNotes.length).toBeGreaterThan(0);
      expect(score.expectedNotes.some((note) => note.hand === 'right')).toBe(true);
      expect(score.expectedNotes.some((note) => note.hand === 'left')).toBe(true);
    }
  });

  it('gives all fourteen scores distinct pitch sequences', () => {
    const sequences = ALL_SCORES.map((score) => score.expectedNotes.map((note) => note.pitch).join(','));
    expect(new Set(sequences).size).toBe(14);
  });
});
