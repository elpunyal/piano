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
