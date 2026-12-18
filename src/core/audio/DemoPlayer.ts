import type { Hand, ScoreData } from '../../types/music';
import { PianoAudioEngine } from './PianoAudioEngine';

export interface DemoAudio {
  noteOn(pitch: number, velocity: number): void;
  noteOff(pitch: number): void;
  stopAll(): void;
}

export interface DemoProgress {
  playing: boolean;
  currentBeat: number;
  currentMeasure: number;
  activePitches: { pitch: number; hand: Hand }[];
}

export interface DemoPlayOptions {
  score: ScoreData;
  tempoPercent: number;
  handFilter: Hand;
  loopRange?: { startMeasure: number; endMeasure: number };
  onProgress?: (state: DemoProgress) => void;
  onComplete?: () => void;
}

export class DemoPlayer {
  private readonly audio: DemoAudio;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private active = new Map<number, Hand>();
  private playing = false;

  constructor(audio: DemoAudio = new PianoAudioEngine()) {
    this.audio = audio;
  }

  play(options: DemoPlayOptions): void {
    this.stop();
    const { score, tempoPercent, handFilter } = options;
    if (!(tempoPercent > 0) || !(score.tempoBpm > 0)) throw new RangeError('Tempo must be positive');
    const loop = options.loopRange;
    const notes = score.expectedNotes.filter((note) =>
      (handFilter === 'both' || note.hand === handFilter) &&
      (!loop || (note.measure >= loop.startMeasure && note.measure <= loop.endMeasure)),
    );
    if (notes.length === 0) {
      options.onProgress?.({ playing: false, currentBeat: 0, currentMeasure: 1, activePitches: [] });
      options.onComplete?.();
      return;
    }
    this.playing = true;
    const millisecondsPerBeat = 60_000 / (score.tempoBpm * tempoPercent / 100);
    const startMeasure = loop?.startMeasure ?? 1;
    const startBeat = loop ? Math.min(...notes.map((note) => note.startBeat)) : 0;
    const lastBeat = Math.max(...notes.map((note) => note.startBeat + note.durationBeats));
    const setTimer = (callback: () => void, delay: number) => {
      const timer = setTimeout(() => { this.timers.delete(timer); callback(); }, Math.max(0, delay));
      this.timers.add(timer);
    };
    for (const note of notes) {
      const onset = Math.max(0, note.startBeat - startBeat);
      setTimer(() => {
        if (!this.playing) return;
        this.audio.noteOn(note.pitch, note.velocityTarget ?? 80);
        this.active.set(note.pitch, note.hand);
        options.onProgress?.({ playing: true, currentBeat: note.startBeat, currentMeasure: note.measure, activePitches: this.snapshot() });
      }, onset * millisecondsPerBeat);
      setTimer(() => {
        if (!this.playing) return;
        this.audio.noteOff(note.pitch);
        this.active.delete(note.pitch);
        options.onProgress?.({ playing: true, currentBeat: note.startBeat + note.durationBeats, currentMeasure: note.measure, activePitches: this.snapshot() });
      }, (onset + note.durationBeats) * millisecondsPerBeat);
    }
    setTimer(() => {
      if (!this.playing) return;
      this.playing = false;
      this.active.clear();
      options.onProgress?.({ playing: false, currentBeat: lastBeat, currentMeasure: notes[notes.length - 1].measure, activePitches: [] });
      options.onComplete?.();
    }, (lastBeat - startBeat) * millisecondsPerBeat);
    void startMeasure;
  }

  stop(): void {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    this.playing = false;
    this.active.clear();
    this.audio.stopAll();
  }

  isPlaying(): boolean { return this.playing; }
  private snapshot(): { pitch: number; hand: Hand }[] {
    return [...this.active].map(([pitch, hand]) => ({ pitch, hand }));
  }
}
