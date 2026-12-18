import { describe, expect, it } from 'vitest';
import { clamp, isBlackKey, midiToNoteName, noteNameToMidi } from './music';

describe('midiToNoteName', () => {
  it('formats MIDI boundaries and middle C', () => {
    expect(midiToNoteName(0)).toBe('C-1');
    expect(midiToNoteName(60)).toBe('C4');
    expect(midiToNoteName(127)).toBe('G9');
  });
  it('uses sharps for black keys', () => {
    expect(midiToNoteName(61)).toBe('C#4');
    expect(midiToNoteName(70)).toBe('A#4');
  });
  it('rejects pitches outside MIDI range', () => {
    expect(() => midiToNoteName(-1)).toThrow(RangeError);
    expect(() => midiToNoteName(128)).toThrow(RangeError);
  });
});

describe('noteNameToMidi', () => {
  it.each([['C-1', 0], ['C4', 60], ['G9', 127], ['C#4', 61], ['Db4', 61], ['Bb3', 58]])('%s -> %i', (name, midi) => {
    expect(noteNameToMidi(name as string)).toBe(midi);
  });
  it('rejects malformed and out-of-range note names', () => {
    for (const name of ['H4', 'C#', 'C10', 'B#4', 'Cb4', '']) expect(() => noteNameToMidi(name)).toThrow(RangeError);
  });
});

describe('isBlackKey', () => {
  it('identifies black-key pitch classes and validates range', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((n) => isBlackKey(n))).toEqual([false, true, false, true, false, false, true]);
    expect(isBlackKey(127)).toBe(false);
    expect(() => isBlackKey(-1)).toThrow(RangeError);
    expect(() => isBlackKey(128)).toThrow(RangeError);
  });
});

describe('clamp', () => {
  it('bounds values and preserves values in range', () => {
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(11, 0, 10)).toBe(10);
  });
  it('rejects reversed bounds', () => expect(() => clamp(1, 2, 0)).toThrow(RangeError));
});
