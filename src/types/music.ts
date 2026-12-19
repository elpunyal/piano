/** MIDI input message category. */
export type MidiMessageType = 'noteon' | 'noteoff' | 'cc';
/** Normalized MIDI event; pitch, velocity and channel use MIDI's zero-based values. */
export interface MidiEvent { type: MidiMessageType; pitch: number; velocity: number; timestamp: number; channel: number; ccNumber?: number; ccValue?: number; source: 'webmidi' | 'websocket' | 'virtual' | 'microphone'; }
export interface MidiSourceStatus { source: MidiEvent['source']; connected: boolean; message?: string; }
export type Hand = 'right' | 'left' | 'both';
export type PracticeMode = 'wait' | 'tempo';
/** A single expected score event, positioned in beats from the piece start. */
export interface ExpectedNote { id: string; pitch: number; startBeat: number; durationBeats: number; measure: number; hand: Hand; velocityTarget?: number; chordSymbol?: string; fingering?: number; }
export interface ScoreData { id: string; title: string; composer: string; moduleId: string; difficulty: 1 | 2 | 3 | 4 | 5; tempoBpm: number; timeSignature: { numerator: number; denominator: number }; keySignature: string; musicXml: string; expectedNotes: ExpectedNote[]; totalMeasures: number; focusSkills: SkillId[]; description: string; tips: string[]; estimatedPracticeTime?: string; }
export interface PlayedNoteEvent { pitch: number; velocity: number; startTimeMs: number; endTimeMs?: number; pedalDownAtStart: boolean; handEstimate: Exclude<Hand, 'both'>; }
export interface PedalEvent { timeMs: number; down: boolean; value: number; }
export interface MeasureMetric { measure: number; pitchAccuracy: number; timingErrorMsAvg: number; timingTrend: 'early' | 'late' | 'steady'; missedNotes: number; extraNotes: number; muddyPedalEvents: number; rightHandVelocityAvg: number; leftHandVelocityAvg: number; }
export interface PerformanceReport { scoreId: string; mode: PracticeMode; tempoPercent: number; timestamp: number; overallScore: number; pitchAccuracy: number; rhythmAccuracy: number; pedalClarity: number; dynamicBalance: number; passed: boolean; masteryDelta: number; measureMetrics: MeasureMetric[]; summaryFlags: string[]; }
export type SkillId = 'sight_reading' | 'rhythm' | 'hand_independence' | 'pedal_dynamics' | 'velocity_agility';
/** Skill mastery percentages, each in the inclusive range 0–100. */
export type SkillProfile = Record<SkillId, number>;
export interface StudentProgress { diagnosticCompleted: boolean; currentLevelLabel: string; skills: SkillProfile; completedScoreIds: string[]; scoreBestResults: Record<string, number>; recentReports: PerformanceReport[]; practiceStreakDays: number; totalPracticeMinutes: number; activeGoal: string; }
export interface TeacherDiagnosis { headline: string; overallAssessment: string; strengths: string[]; issuesByMeasure: { measure: number; issue: string; fix: string; drillSuggestion: string }[]; nextRecommendedScoreId: string; recommendedTempoPercent: number; recommendedMode: PracticeMode; encouragement: string; source: 'local' | 'llm'; }
export interface TeacherChatMessage { id: string; role: 'user' | 'assistant'; content: string; timestamp: number; }

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const PITCH_CLASS: Record<string, number> = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function assertMidi(midi: number): void { if (!Number.isInteger(midi) || midi < 0 || midi > 127) throw new RangeError('MIDI pitch must be an integer from 0 to 127'); }
/** Convert a MIDI pitch to sharp-based scientific pitch notation (middle C is C4). */
export function midiToNoteName(midi: number): string { assertMidi(midi); return `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`; }
/** Convert sharp/flat scientific pitch notation to MIDI; invalid or out-of-range names throw RangeError. */
export function noteNameToMidi(name: string): number {
  const match = /^([A-G])([#b]?)(-?\d+)$/.exec(name);
  if (!match) throw new RangeError(`Invalid note name: ${name}`);
  const pitchClass = PITCH_CLASS[match[1] + match[2]];
  const octave = Number(match[3]);
  const midi = (octave + 1) * 12 + pitchClass;
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) throw new RangeError(`Note is outside MIDI range: ${name}`);
  return midi;
}
/** Whether a MIDI pitch maps to a black key on a standard piano keyboard. */
export function isBlackKey(midi: number): boolean { assertMidi(midi); return [1, 3, 6, 8, 10].includes(midi % 12); }
/** Constrain a number to the inclusive interval [min, max]. */
export function clamp(value: number, min: number, max: number): number { if (min > max) throw new RangeError('Minimum cannot exceed maximum'); return Math.min(max, Math.max(min, value)); }
