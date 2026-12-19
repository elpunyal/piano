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

interface ScheduledEvent {
  beat: number;
  fired: boolean;
  run: () => void;
}

export class DemoPlayer {
  private readonly audio: DemoAudio;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private events: ScheduledEvent[] = [];
  private active = new Map<number, Hand>();
  private playing = false;
  private options?: DemoPlayOptions;
  private anchorBeat = 0;
  private anchorTimeMs = 0;
  private msPerBeat = 0;
  private endBeat = 0;

  constructor(audio: DemoAudio = new PianoAudioEngine()) { this.audio = audio; }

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
    this.options = options;
    this.anchorBeat = Math.min(...notes.map((note) => note.startBeat));
    this.endBeat = Math.max(...notes.map((note) => note.startBeat + note.durationBeats));
    this.anchorTimeMs = Date.now();
    this.msPerBeat = (60_000 / score.tempoBpm) * (100 / tempoPercent);
    this.events = [];
    for (const note of notes) {
      this.events.push({
        beat: note.startBeat,
        fired: false,
        run: () => {
          this.audio.noteOn(note.pitch, note.velocityTarget ?? 80);
          this.active.set(note.pitch, note.hand);
          options.onProgress?.({ playing: true, currentBeat: note.startBeat, currentMeasure: note.measure, activePitches: this.snapshot() });
        },
      });
      this.events.push({
        beat: note.startBeat + note.durationBeats,
        fired: false,
        run: () => {
          this.audio.noteOff(note.pitch);
          this.active.delete(note.pitch);
          options.onProgress?.({ playing: true, currentBeat: note.startBeat + note.durationBeats, currentMeasure: note.measure, activePitches: this.snapshot() });
        },
      });
    }
    this.events.push({
      beat: this.endBeat,
      fired: false,
      run: () => {
        this.playing = false;
        this.active.clear();
        options.onProgress?.({ playing: false, currentBeat: this.endBeat, currentMeasure: notes[notes.length - 1].measure, activePitches: [] });
        options.onComplete?.();
      },
    });
    this.schedulePendingEvents();
  }

  setTempoPercent(tempoPercent: number): void {
    if (!(tempoPercent > 0)) throw new RangeError('Tempo must be positive');
    if (!this.playing || !this.options) return;
    const now = Date.now();
    const currentBeat = this.anchorBeat + (now - this.anchorTimeMs) / this.msPerBeat;
    const clampedPercent = Math.min(200, Math.max(1, tempoPercent));
    this.anchorBeat = currentBeat;
    this.anchorTimeMs = now;
    this.msPerBeat = (60_000 / this.options.score.tempoBpm) * (100 / clampedPercent);
    this.clearTimers();
    this.schedulePendingEvents(currentBeat);
  }

  private schedulePendingEvents(currentBeat = this.anchorBeat): void {
    for (const event of this.events) {
      if (event.fired) continue;
      const timer = setTimeout(() => {
        this.timers.delete(timer);
        if (!this.playing || event.fired) return;
        event.fired = true;
        event.run();
      }, Math.max(0, Math.round((event.beat - currentBeat) * this.msPerBeat)));
      this.timers.add(timer);
    }
  }

  private clearTimers(): void {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
  }

  stop(): void {
    this.clearTimers();
    this.events = [];
    this.playing = false;
    this.active.clear();
    this.options = undefined;
    this.audio.stopAll();
  }

  isPlaying(): boolean { return this.playing; }
  private snapshot(): { pitch: number; hand: Hand }[] {
    return [...this.active].map(([pitch, hand]) => ({ pitch, hand }));
  }
}
