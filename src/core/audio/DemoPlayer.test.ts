import { afterEach, describe, expect, it, vi } from 'vitest';
import { DemoPlayer, type DemoAudio } from './DemoPlayer';
import { ALL_SCORES } from '../../curriculum/curriculumData';

describe('DemoPlayer', () => {
  afterEach(() => vi.useRealTimers());
  it('schedules note on/off at the score tempo and reports progress', () => {
    vi.useFakeTimers();
    const audio: DemoAudio = { noteOn: vi.fn(), noteOff: vi.fn(), stopAll: vi.fn() };
    const complete = vi.fn();
    const progress = vi.fn();
    const player = new DemoPlayer(audio);
    player.play({ score: ALL_SCORES[0], tempoPercent: 100, handFilter: 'right', onComplete: complete, onProgress: progress });
    expect(player.isPlaying()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(audio.noteOn).toHaveBeenCalled();
    vi.runAllTimers();
    expect(audio.noteOff).toHaveBeenCalled();
    expect(progress).toHaveBeenCalled();
    expect(complete).toHaveBeenCalledOnce();
    expect(player.isPlaying()).toBe(false);
  });
  it('changes tempo mid-playback without replaying notes and completes normally', () => {
    vi.useFakeTimers();
    const audio: DemoAudio = { noteOn: vi.fn(), noteOff: vi.fn(), stopAll: vi.fn() };
    const player = new DemoPlayer(audio);
    const score = {
      ...ALL_SCORES[0],
      tempoBpm: 60,
      expectedNotes: [
        { ...ALL_SCORES[0].expectedNotes[0], pitch: 60, startBeat: 0, durationBeats: 1 },
        { ...ALL_SCORES[0].expectedNotes[0], pitch: 62, startBeat: 2, durationBeats: 1 },
      ],
    };
    const complete = vi.fn();
    player.play({ score, tempoPercent: 100, handFilter: 'both', onComplete: complete });
    vi.advanceTimersByTime(500);
    expect(audio.noteOn).toHaveBeenCalledTimes(1);
    player.setTempoPercent(50);
    vi.advanceTimersByTime(999);
    expect(audio.noteOn).toHaveBeenCalledTimes(1);
    expect(audio.noteOff).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(audio.noteOff).toHaveBeenCalledWith(60);
    expect(audio.noteOn).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2000);
    expect(audio.noteOn).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(2000);
    expect(audio.noteOff).toHaveBeenCalledWith(62);
    expect(complete).toHaveBeenCalledOnce();
    expect(player.isPlaying()).toBe(false);
  });

  it('filters hands and loop measures and stop cancels pending notes', () => {
    vi.useFakeTimers();
    const audio: DemoAudio = { noteOn: vi.fn(), noteOff: vi.fn(), stopAll: vi.fn() };
    const player = new DemoPlayer(audio);
    player.play({ score: ALL_SCORES[0], tempoPercent: 100, handFilter: 'left', loopRange: { startMeasure: 2, endMeasure: 2 } });
    vi.runAllTimers();
    expect(audio.noteOn).toHaveBeenCalled();
    player.play({ score: ALL_SCORES[0], tempoPercent: 100, handFilter: 'both' });
    player.stop();
    vi.runAllTimers();
    expect(audio.stopAll).toHaveBeenCalled();
    expect(player.isPlaying()).toBe(false);
  });
});
