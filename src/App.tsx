import { useEffect, useMemo, useRef, useState } from 'react';
import { GraduationCap, Music, Sparkles, Zap } from 'lucide-react';
import { ALL_SCORES, COURSES, DEFAULT_START_SCORE_ID } from './curriculum/curriculumData';
import { createInitialProgress, applyPerformanceToProgress, requestTeacherDiagnosis, sendTeacherChat } from './core/teacher/PianoTeacherEngine';
import { MidiInputManager } from './core/midi/MidiInputManager';
import { PianoAudioEngine } from './core/audio/PianoAudioEngine';
import { DemoPlayer } from './core/audio/DemoPlayer';
import { WaitModeTracker, evaluatePerformance } from './core/evaluator/PerformanceEvaluator';
import type { ExpectedNote, Hand, PracticeMode, PerformanceReport, ScoreData, StudentProgress, TeacherDiagnosis, PlayedNoteEvent, PedalEvent, MidiSourceStatus } from './types/music';
import SheetMusicViewer from './components/SheetMusicViewer';
import VirtualKeyboard from './components/VirtualKeyboard';
import PracticeControls, { type StudioViewMode } from './components/PracticeControls';
import TeacherPanel from './components/TeacherPanel';
import CurriculumView from './components/CurriculumView';
import FallingNotesCanvas from './components/FallingNotesCanvas';
import LessonBriefCard from './components/LessonBriefCard';
import GymView from './components/GymView';

type StudioTab = 'Estudio' | 'Cursos' | 'Gimnasio Infinito' | 'Profesor IA';

function readStored<T>(key: string, fallback: () => T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback();
  } catch {
    return fallback();
  }
}

export default function App() {
  const [progress, setProgress] = useState<StudentProgress>(() => readStored('piano-progress', createInitialProgress));
  const [custom, setCustom] = useState<ScoreData[]>(() => readStored('piano-custom-scores', () => []));
  const [score, setScore] = useState(ALL_SCORES.find((item) => item.id === DEFAULT_START_SCORE_ID) ?? ALL_SCORES[0]);
  const [tab, setTab] = useState<StudioTab>('Estudio');
  const [mode, setMode] = useState<PracticeMode>('wait');
  const [hand, setHand] = useState<Hand>('both');
  const [tempo, setTempo] = useState(100);
  const [auto, setAuto] = useState(true);
  const [metronome, setMetronome] = useState(true);
  const [loop, setLoop] = useState<[number, number]>(() => [1, (ALL_SCORES.find((item) => item.id === DEFAULT_START_SCORE_ID) ?? ALL_SCORES[0]).totalMeasures]);
  const [viewMode, setViewMode] = useState<StudioViewMode>('dual');
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [pressed, setPressed] = useState<number[]>([]);
  const [sustain, setSustain] = useState(false);
  const [report, setReport] = useState<PerformanceReport | null>(null);
  const [diagnosis, setDiagnosis] = useState<TeacherDiagnosis | null>(null);
  const [status, setStatus] = useState<MidiSourceStatus>();
  const [lan, setLan] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [beatPulse, setBeatPulse] = useState(false);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoActivePitches, setDemoActivePitches] = useState<{ pitch: number; hand: Hand }[]>([]);
  const [demoBeat, setDemoBeat] = useState(0);
  const [elapsedBeat, setElapsedBeat] = useState(0);
  const [lastNoteOn, setLastNoteOn] = useState<{ pitch: number; timestamp: number } | null>(null);
  const [briefOpen, setBriefOpen] = useState(true);
  const manager = useRef(new MidiInputManager());
  const audio = useRef(new PianoAudioEngine());
  const demoPlayer = useRef<DemoPlayer | null>(null);
  const tracker = useRef<WaitModeTracker | undefined>(undefined);
  const played = useRef<PlayedNoteEvent[]>([]);
  const pedals = useRef<PedalEvent[]>([]);
  const started = useRef(0);
  const scores = useMemo(() => [...ALL_SCORES, ...custom], [custom]);

  if (!demoPlayer.current) demoPlayer.current = new DemoPlayer(audio.current);

  const currentStep = tracker.current?.getCurrentStep() ?? null;
  const currentExpectedNotes: ExpectedNote[] = useMemo(() => {
    if (mode === 'wait' && running && currentStep) {
      return score.expectedNotes.filter((note) =>
        note.measure === currentStep.measure &&
        Math.abs(note.startBeat - currentStep.startBeat) <= 0.01 &&
        (hand === 'both' || note.hand === hand || note.hand === 'both'),
      );
    }
    if (mode === 'wait' && !running) {
      const first = score.expectedNotes.find((note) => hand === 'both' || note.hand === hand || note.hand === 'both');
      return first ? score.expectedNotes.filter((note) => note.measure === first.measure && Math.abs(note.startBeat - first.startBeat) <= 0.01 && (hand === 'both' || note.hand === hand || note.hand === 'both')) : [];
    }
    const beat = score.expectedNotes[step]?.startBeat;
    return beat === undefined ? [] : score.expectedNotes.filter((note) => Math.abs(note.startBeat - beat) <= 0.01 && (hand === 'both' || note.hand === hand || note.hand === 'both'));
  }, [mode, running, currentStep?.measure, currentStep?.startBeat, score, hand, step]);
  const currentBeat = demoPlaying ? demoBeat : mode === 'wait' ? currentStep?.startBeat ?? 0 : elapsedBeat;

  useEffect(() => {
    localStorage.setItem('piano-progress', JSON.stringify(progress));
  }, [progress]);
  useEffect(() => {
    localStorage.setItem('piano-custom-scores', JSON.stringify(custom));
  }, [custom]);

  function stopDemo() {
    demoPlayer.current?.stop();
    setDemoPlaying(false);
    setDemoActivePitches([]);
  }

  function finish() {
    if (!running) return;
    const result = evaluatePerformance({ score, playedNotes: played.current, pedalEvents: pedals.current, mode, tempoPercent: tempo, handFilter: hand, loopRange: { startMeasure: loop[0], endMeasure: loop[1] } });
    setReport(result);
    const updatedProgress = applyPerformanceToProgress(progress, result, score);
    setProgress(updatedProgress);
    setRunning(false);
    void requestTeacherDiagnosis(result, score, updatedProgress, scores).then(setDiagnosis);
    if (auto && result.passed && result.overallScore >= 90) setTempo((value) => Math.min(120, value + 5));
  }

  useEffect(() => {
    const removeStatus = manager.current.onStatusChange(setStatus);
    const removeEvents = manager.current.onEvent((event) => {
      if (event.type === 'noteon') {
        setPressed((notes) => notes.includes(event.pitch) ? notes : [...notes, event.pitch]);
        setLastNoteOn({ pitch: event.pitch, timestamp: Date.now() });
        audio.current.noteOn(event.pitch, event.velocity);
        if (running) {
          played.current.push({ pitch: event.pitch, velocity: event.velocity, startTimeMs: Date.now() - started.current, pedalDownAtStart: manager.current.isSustainDown(), handEstimate: event.pitch >= 60 ? 'right' : 'left' });
          if (mode === 'wait') {
            const result = tracker.current?.handleNoteOn(event.pitch);
            if (result?.stepCompleted) setStep(result.currentStepIndex);
            if (result?.finished) finish();
          }
        }
      } else if (event.type === 'noteoff') {
        setPressed((notes) => notes.filter((pitch) => pitch !== event.pitch));
        audio.current.noteOff(event.pitch);
      } else if (event.ccNumber === 64) {
        const down = (event.ccValue ?? 0) >= 64;
        setSustain(down);
        audio.current.setSustain(down);
        pedals.current.push({ timeMs: Date.now() - started.current, down, value: event.ccValue ?? 0 });
      }
    });
    fetch('/api/health').then((response) => response.json()).then((data) => setLan(data.lanAddresses ?? [])).catch(() => undefined);
    return () => {
      stopDemo();
      removeStatus();
      removeEvents();
      manager.current.disconnectAll();
      audio.current.dispose();
    };
  }, [running, mode]);

  useEffect(() => {
    if (!running || mode !== 'tempo') return;
    const beatMs = 60_000 / (score.tempoBpm * tempo / 100);
    let count = 0;
    const timer = window.setInterval(() => {
      count += 1;
      setElapsedBeat(count);
      setBeatPulse((value) => !value);
      if (metronome) audio.current.playMetronomeClick(count % score.timeSignature.numerator === 1);
    }, beatMs);
    return () => window.clearInterval(timer);
  }, [running, mode, score, tempo, metronome]);

  function start() {
    if (running) {
      finish();
      return;
    }
    stopDemo();
    void audio.current.init();
    played.current = [];
    pedals.current = [];
    started.current = Date.now();
    setElapsedBeat(0);
    tracker.current = new WaitModeTracker(score.expectedNotes, hand, { startMeasure: loop[0], endMeasure: loop[1] });
    setStep(0);
    setReport(null);
    setDiagnosis(null);
    setRunning(true);
  }

  function reset() {
    setRunning(false);
    setStep(0);
    tracker.current = undefined;
    played.current = [];
    audio.current.stopAll();
  }

  function virtualNote(pitch: number, on: boolean) {
    if (on) manager.current.emitVirtualNoteOn(pitch);
    else manager.current.emitVirtualNoteOff(pitch);
  }

  function toggleDemo() {
    if (demoPlaying) {
      stopDemo();
      return;
    }
    if (running) reset();
    void audio.current.init();
    demoPlayer.current?.play({
      score,
      tempoPercent: tempo,
      handFilter: hand,
      loopRange: { startMeasure: loop[0], endMeasure: loop[1] },
      onProgress: (state) => {
        setDemoPlaying(state.playing);
        setDemoBeat(state.currentBeat);
        setDemoActivePitches(state.activePitches);
      },
      onComplete: () => {
        setDemoPlaying(false);
        setDemoActivePitches([]);
      },
    });
  }

  function selectScore(selected: ScoreData, options?: { mode?: PracticeMode; tempo?: number }) {
    stopDemo();
    if (running) reset();
    setScore(selected);
    setLoop([1, selected.totalMeasures]);
    setStep(0);
    if (options?.mode) setMode(options.mode);
    if (options?.tempo !== undefined) setTempo(options.tempo);
    setTab('Estudio');
  }

  const tabs: { label: StudioTab; Icon: typeof Music }[] = [
    { label: 'Estudio', Icon: Music },
    { label: 'Cursos', Icon: GraduationCap },
    { label: 'Gimnasio Infinito', Icon: Zap },
    { label: 'Profesor IA', Icon: Sparkles },
  ];

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/90 px-4 py-4 backdrop-blur-xl md:px-8">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[.24em] text-amber-300">Piano Return Studio</p>
            <h1 className="mt-1 text-lg font-bold">{score.title}</h1>
            <p className="text-xs text-slate-400">{score.composer} · {score.keySignature} · {score.timeSignature.numerator}/{score.timeSignature.denominator}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-xs font-semibold text-amber-100">{progress.currentLevelLabel}</span>
            <span className="rounded-full bg-white/5 px-3 py-2 text-xs text-slate-300">{progress.completedScoreIds.length}/{ALL_SCORES.length} partituras</span>
          </div>
        </div>
        <nav className="mx-auto mt-4 flex max-w-[1600px] gap-2 overflow-x-auto" aria-label="Navegación principal">
          {tabs.map(({ label, Icon }) => <button key={label} type="button" onClick={() => setTab(label)} className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${tab === label ? 'bg-amber-300 text-slate-950' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}><Icon size={17} />{label}</button>)}
        </nav>
      </header>
      {error && <div role="alert" className="mx-auto mt-4 max-w-7xl rounded-xl bg-rose-400/15 p-4 text-rose-200">{error}<button onClick={() => setError('')} className="ml-4 underline">Cerrar</button></div>}

      {tab === 'Estudio' && <div className="mx-auto grid max-w-[1600px] gap-6 p-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:p-8">
        <section className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-gradient-to-r from-indigo-950 to-slate-900 p-5">
            <div><p className="text-xs font-bold uppercase tracking-[.2em] text-sky-300">Estudio de concierto</p><h2 className="mt-1 text-2xl font-black">{score.title}</h2><p className="mt-1 text-sm text-slate-400">{score.description}</p></div>
            <div className="flex flex-wrap items-center gap-3"><div className="flex items-center gap-3 rounded-2xl bg-slate-950/70 px-4 py-3"><span className={`h-3 w-3 rounded-full ${running && mode === 'tempo' && beatPulse ? 'bg-amber-300 shadow-[0_0_16px_4px_rgba(252,211,77,.6)]' : 'bg-amber-300/60'}`} /><strong>{Math.round(score.tempoBpm * tempo / 100)} BPM</strong></div>{(() => { const courseIndex = COURSES.findIndex((course) => course.scoreIds.includes(score.id)); const course = COURSES[courseIndex]; if (!course) return null; const scoreIndex = course.scoreIds.indexOf(score.id); const nextId = course.scoreIds[scoreIndex + 1] ?? COURSES[courseIndex + 1]?.scoreIds[0]; const next = scores.find((item) => item.id === nextId); return <><span className="rounded-full border border-sky-300/20 bg-sky-300/10 px-3 py-2 text-xs font-semibold text-sky-100">Curso {course.order} · {course.title}</span>{next && <button onClick={() => selectScore(next)} className="rounded-xl bg-sky-300 px-4 py-3 text-sm font-bold text-slate-950">Siguiente lección →</button>}</>; })()}</div>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[.04] px-4 py-3"><div><p className="font-semibold">Mini-clase del profesor</p><p className="text-xs text-slate-400">Una guía técnica para esta partitura</p></div><button aria-expanded={briefOpen} onClick={() => setBriefOpen((value) => !value)} className="rounded-lg bg-white/10 px-3 py-2 text-sm">{briefOpen ? 'Ocultar' : 'Mostrar'}</button></div>
          {briefOpen && <LessonBriefCard score={score} />}
          <PracticeControls running={running} onStart={start} onReset={reset} demoPlaying={demoPlaying} onToggleDemo={toggleDemo} viewMode={viewMode} setViewMode={setViewMode} mode={mode} setMode={setMode} hand={hand} setHand={setHand} tempo={tempo} setTempo={setTempo} auto={auto} setAuto={setAuto} metronome={metronome} setMetronome={setMetronome} loop={loop} maxMeasure={score.totalMeasures} setLoop={setLoop} connectMidi={() => void manager.current.connectWebMidi()} connectBridge={() => manager.current.connectWebSocket(`ws://${location.hostname}:3001/ws/midi`)} status={status} lan={lan} />
          {viewMode !== 'falling' && <SheetMusicViewer score={score} step={step} loop={loop} currentExpected={currentExpectedNotes} isDemoPlaying={demoPlaying} />}
          {viewMode !== 'sheet' && <FallingNotesCanvas notes={score.expectedNotes.filter((note) => hand === 'both' || note.hand === hand || note.hand === 'both')} currentBeat={currentBeat} active={running || demoPlaying} />}
          <VirtualKeyboard pressed={pressed} expected={currentExpectedNotes} demoPitches={demoActivePitches} sustain={sustain} onNote={virtualNote} onSustain={(down) => manager.current.emitVirtualSustain(down)} />
        </section>
        <aside className="hidden lg:block"><TeacherPanel progress={progress} report={report} diagnosis={diagnosis} score={score} onApply={() => { const recommended = scores.find((item) => item.id === diagnosis?.nextRecommendedScoreId); if (recommended) selectScore(recommended, { mode: diagnosis?.recommendedMode, tempo: diagnosis?.recommendedTempoPercent }); else setTab('Estudio'); }} onChat={(message) => sendTeacherChat(message, progress, { currentScore: score, lastReport: report })} /></aside>
      </div>}
      {tab === 'Profesor IA' && <div className="mx-auto max-w-6xl p-4 lg:p-8"><TeacherPanel progress={progress} report={report} diagnosis={diagnosis} score={score} onApply={() => { const recommended = scores.find((item) => item.id === diagnosis?.nextRecommendedScoreId); if (recommended) selectScore(recommended, { mode: diagnosis?.recommendedMode, tempo: diagnosis?.recommendedTempoPercent }); }} onChat={(message) => sendTeacherChat(message, progress, { currentScore: score, lastReport: report })} /></div>}
      {tab === 'Cursos' && <CurriculumView progress={progress} scores={scores} onSelect={selectScore} onImport={(item) => setCustom((items) => [...items.filter((existing) => existing.id !== item.id), item])} onError={setError} />}
      {tab === 'Gimnasio Infinito' && <GymView pressedPitches={pressed} lastNoteOn={lastNoteOn} onVirtualNote={virtualNote} sustain={sustain} onVirtualSustain={(down) => manager.current.emitVirtualSustain(down)} />}
    </main>
  );
}
