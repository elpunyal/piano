import { describe, expect, it } from 'vitest';
import { detectPitchHz, frequencyToMidi, MicrophonePitchTracker } from './MicrophonePitchDetector';
function tone(hz: number, rate = 44100, amplitude = 0.3) { return Float32Array.from({ length: 4096 }, (_, i) => amplitude * Math.sin(2 * Math.PI * hz * i / rate)); }
describe('microphone pitch detection', () => {
  it('converts valid piano frequencies to MIDI', () => { expect(frequencyToMidi(440)).toBe(69); expect(frequencyToMidi(261.63)).toBe(60); expect(frequencyToMidi(20)).toBeNull(); expect(frequencyToMidi(5000)).toBeNull(); });
  it.each([[440, 440], [261.63, 261.63], [293.66, 293.66]])('detects %i Hz', (input, expected) => { expect(detectPitchHz(tone(input), 44100)?.hz).toBeCloseTo(expected, 0); });
  it('rejects silence', () => { expect(detectPitchHz(new Float32Array(4096), 44100)).toBeNull(); });
  it('debounces glitches and releases after three silent frames', () => {
    const tracker = new MicrophonePitchTracker();
    expect(tracker.processFrame(tone(440), 44100, 0)).toEqual([]);
    expect(tracker.processFrame(tone(293.66), 44100, 1)).toEqual([]);
    expect(tracker.processFrame(tone(440), 44100, 2)).toEqual([]);
    const onset = tracker.processFrame(tone(440), 44100, 3);
    expect(onset).toHaveLength(1); expect(onset[0]).toMatchObject({ type: 'noteon', pitch: 69, source: 'microphone' });
    tracker.processFrame(new Float32Array(4096), 44100, 4); tracker.processFrame(new Float32Array(4096), 44100, 5);
    expect(tracker.processFrame(new Float32Array(4096), 44100, 6)[0]).toMatchObject({ type: 'noteoff', pitch: 69 });
  });
});
