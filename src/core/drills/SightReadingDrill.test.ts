import { describe, expect, it } from 'vitest';
import { checkChordAnswer, formatSpanishNoteName, generateChordChallenge, generateSightReadingChallenge } from './SightReadingDrill';

describe('SightReadingDrill', () => {
  it('creates varied staff challenges without repeating the previous pitch', () => {
    const first = generateSightReadingChallenge(1, 'grand');
    const next = generateSightReadingChallenge(1, 'grand', first.pitch);
    expect(next.pitch).not.toBe(first.pitch);
    expect(['treble', 'bass']).toContain(first.clef);
    expect(next.staffPosition).toEqual(expect.any(Number));
  });
  it('formats Spanish names and generates varied chord challenges', () => {
    expect(formatSpanishNoteName(60)).toBe('Do 4');
    expect(formatSpanishNoteName(66)).toBe('Fa# 4');
    const first = generateChordChallenge(1);
    const next = generateChordChallenge(1, first.symbol);
    expect(next.symbol).not.toBe(first.symbol);
    expect(checkChordAnswer(first, first.examplePitches)).toMatchObject({ matched: true, missingCount: 0 });
    expect(checkChordAnswer(first, [first.rootPitch, first.rootPitch + 4, first.rootPitch + 19])).toMatchObject({ matched: true, missingCount: 0 });
    expect(checkChordAnswer(first, [first.rootPitch, first.rootPitch + 4, first.rootPitch + 1]).matched).toBe(false);
  });
});
