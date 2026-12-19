import { describe, expect, it } from 'vitest';
import { ALL_SCORES, COURSES, CURRICULUM_MODULES } from './curriculumData';
import { COURSE_ESTIMATES, getEstimatedPracticeTime } from './curriculum';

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
      expect([1, 2, 3, 4, 5]).toContain(score.difficulty);
    }
  });
  it('synchronizes both MusicXML staves and encodes simultaneous notes as chords', () => {
    const first = ALL_SCORES.find(({ title }) => title.startsWith('Lección 1.1'))!;
    for (const score of ALL_SCORES) {
      const document = new DOMParser().parseFromString(score.musicXml, 'application/xml');
      const measures = [...document.querySelectorAll('score-partwise part measure')];
      measures.forEach((measure) => {
        const voices = [...measure.querySelectorAll('note voice')].map((voice) => voice.textContent);
        if (!voices.includes('1') || !voices.includes('2')) return;
        const backup = measure.querySelector('backup > duration');
        expect(backup, `${score.id} measure ${measure.getAttribute('number')}`).not.toBeNull();
        const rightDuration = [...measure.querySelectorAll('note')]
          .filter((note) => note.querySelector('voice')?.textContent === '1' && !note.querySelector('chord'))
          .reduce((total, note) => total + Number(note.querySelector('duration')?.textContent), 0);
        expect(Number(backup!.textContent)).toBe(rightDuration);
        if (score === first) expect(Number(backup!.textContent)).toBe(48);
      });
    }
    const octaveScore = ALL_SCORES.find(({ id }) => id.includes('octaves'))!;
    const octaveDocument = new DOMParser().parseFromString(octaveScore.musicXml, 'application/xml');
    expect(octaveDocument.querySelector('note chord')).not.toBeNull();
  });
  it('estimates practice time for every built-in score and provides generated and imported fallbacks', () => {
    for (const course of COURSES) {
      const mappedIds = Object.keys(COURSE_ESTIMATES[course.id] ?? {}).sort();
      expect(mappedIds).toEqual([...course.scoreIds].sort());
    }
    for (const score of ALL_SCORES) expect(getEstimatedPracticeTime(score).trim().length, score.id).toBeGreaterThan(0);
    const generated = { ...ALL_SCORES[0], id: 'test-generated', moduleId: 'generated' };
    expect(getEstimatedPracticeTime(generated)).toMatch(/min/);
    const custom = { ...ALL_SCORES[0], id: 'imported-custom', moduleId: 'imported', difficulty: 5 as const, totalMeasures: 12 };
    expect(getEstimatedPracticeTime(custom)).toMatch(/h/);
  });
  it('starts Course 1 gently and increases tempo progressively through Lesson 1.4', () => {
    const course = COURSES.find(({ id }) => id === 'course-1-return');
    expect(course).toBeDefined();
    const lessons = course!.scoreIds.map((id) => ALL_SCORES.find((score) => score.id === id)!);
    expect(lessons.map(({ tempoBpm }) => tempoBpm)).toEqual([76, 86, 96, 108]);
    expect(lessons[0].tempoBpm).toBeLessThanOrEqual(80);
    expect(lessons[0].tempoBpm).toBeLessThanOrEqual(lessons[1].tempoBpm);
    expect(lessons[1].tempoBpm).toBeLessThanOrEqual(lessons[2].tempoBpm);
    expect(lessons[2].tempoBpm).toBeLessThanOrEqual(lessons[3].tempoBpm);
  });
  it('keeps the first Course 1 lesson approachable in pitch, rhythm, and accompaniment', () => {
    const first = ALL_SCORES.find(({ id }) => id === 'c1-hanon-virtuoso')!;
    expect(first.title).toBe('Lección 1.1 — Despertar de Dedos en Do Mayor');
    expect(first.keySignature).toBe('C');
    expect(first.difficulty).toBe(1);
    expect(first.totalMeasures).toBe(8);
    const right = first.expectedNotes.filter(({ hand }) => hand === 'right');
    const left = first.expectedNotes.filter(({ hand }) => hand === 'left');
    expect(right.every(({ pitch }) => pitch >= 60 && pitch <= 69 && [0, 2, 4, 5, 7, 9].includes(pitch % 12))).toBe(true);
    expect(right.some(({ durationBeats }) => durationBeats === 1)).toBe(true);
    expect(right.some(({ durationBeats }) => durationBeats === 0.5)).toBe(true);
    expect(left.every(({ pitch }) => [48, 43, 45, 41].includes(pitch))).toBe(true);
    expect(left.every(({ durationBeats }) => durationBeats === 2)).toBe(true);
    expect(first.musicXml).not.toContain('<alter>');
    expect(getEstimatedPracticeTime(first)).toBe('~45 min (1–2 días)');
  });
  it('gives all sixteen scores distinct pitch sequences', () => {
    const sequences = ALL_SCORES.map((score) => score.expectedNotes.map((note) => note.pitch).join(','));
    expect(new Set(sequences).size).toBe(16);
  });
});
