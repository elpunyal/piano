import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, Clock3, GraduationCap, Music, Trash2, Zap } from 'lucide-react';
import { ALL_SCORES, COURSES, DEFAULT_START_SCORE_ID } from './curriculum/curriculumData';
import { getEstimatedPracticeTime } from './curriculum/curriculum';
import { generateAdaptiveLesson, type GeneratedLessonStyle } from './curriculum/lessonGenerator';
import type { LessonGuide } from './curriculum/lessonGuides';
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
import LessonStepper from './components/LessonStepper';

export const APP_VERSION = 'v1.8';

type StudioTab = 'Practicar' | 'Cursos' | 'Gimnasio';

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
  const [generatedGuides, setGeneratedGuides] = useState<Record<string, LessonGuide>>(() => readStored('piano-generated-guides', () => ({})));
  const [score, setScore] = useState(() => {
    const savedId = localStorage.getItem('piano-active-score-id');
    const availableScores = [...ALL_SCORES, ...readStored<ScoreData[]>('piano-custom-scores', () => [])];
    return availableScores.find((item) => item.id === savedId) ?? availableScores.find((item) => item.id === DEFAULT_START_SCORE_ID) ?? ALL_SCORES[0];
  });
  const [tab, setTab] = useState<StudioTab>('Practicar');
  const [focusMode, setFocusMode] = useState(() => localStorage.getItem('piano-focus-mode') === 'true');
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<PracticeMode>('wait');
  const [hand, setHand] = useState<Hand>('both');
  const [tempo, setTempo] = useState(100);
  const [auto, setAuto] = useState(true);
  const [metronome, setMetronome] = useState(true);
  const [loop, setLoop] = useState<[number, number]>(() => [1, (ALL_SCORES.find((item) => item.id === DEFAULT_START_SCORE_ID) ?? ALL_SCORES[0]).totalMeasures]);
  const [viewMode, setViewMode] = useState<StudioViewMode>('sheet');
  const [showNoteNames, setShowNoteNames] = useState(() => localStorage.getItem('piano-show-note-names') === 'true');
  const [dockedKeyboard, setDockedKeyboard] = useState(() => localStorage.getItem('piano-docked-keyboard') !== 'false');
  const [keyboardCollapsed, setKeyboardCollapsed] = useState(() => localStorage.getItem('piano-docked-keyboard') !== 'false');
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [pressed, setPressed] = useState<number[]>([]);
  const [sustain, setSustain] = useState(false);
  const [report, setReport] = useState<PerformanceReport | null>(null);
  const [diagnosis, setDiagnosis] = useState<TeacherDiagnosis | null>(null);
  const [welcomeDismissed, setWelcomeDismissed] = useState(() => localStorage.getItem('piano-welcome-dismissed') === 'true');
  const [lessonProgress, setLessonProgress] = useState<Record<string, { hasHeardDemo: boolean; hasPracticedWait: boolean; hasPassedTempo: boolean }>>({});
  const [status, setStatus] = useState<MidiSourceStatus>();
  const statusRef = useRef<MidiSourceStatus | undefined>(undefined);
  const [micActive, setMicActive] = useState(false);
  const [stateSynced, setStateSynced] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);
  const hydrated = useRef(false);
  const [lan, setLan] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [beatPulse, setBeatPulse] = useState(false);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoActivePitches, setDemoActivePitches] = useState<{ pitch: number; hand: Hand }[]>([]);
  const [demoBeat, setDemoBeat] = useState(0);
  const [elapsedBeat, setElapsedBeat] = useState(0);
  const [lastNoteOn, setLastNoteOn] = useState<{ pitch: number; timestamp: number } | null>(null);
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
    if (demoPlaying) return score.expectedNotes.filter((note) => Math.abs(note.startBeat - demoBeat) <= 0.01 && (hand === 'both' || note.hand === hand || note.hand === 'both'));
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
  }, [mode, running, currentStep?.measure, currentStep?.startBeat, score, hand, step, demoPlaying, demoBeat]);
  const currentBeat = demoPlaying ? demoBeat : mode === 'wait' ? currentStep?.startBeat ?? 0 : elapsedBeat;

  useEffect(() => {
    const unlockAudio = () => audio.current.unlock();
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('touchstart', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/state').then((response) => response.json()).then((data: { state?: { progress?: StudentProgress; activeScoreId?: string; customScores?: ScoreData[]; generatedGuides?: Record<string, LessonGuide>; welcomeDismissed?: boolean } | null }) => {
      if (cancelled) return;
      if (data.state) {
        const state = data.state;
        if (state.progress) setProgress(state.progress);
        if (state.customScores) setCustom(state.customScores);
        if (state.generatedGuides) setGeneratedGuides(state.generatedGuides);
        if (state.welcomeDismissed !== undefined) setWelcomeDismissed(state.welcomeDismissed);
        if (state.activeScoreId) {
          const savedScore = [...ALL_SCORES, ...(state.customScores ?? [])].find((item) => item.id === state.activeScoreId);
          if (savedScore) setScore(savedScore);
        }
      }
      hydrated.current = true;
    }).catch(() => { hydrated.current = true; });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    localStorage.setItem('piano-active-score-id', score.id);
  }, [score.id]);
  useEffect(() => {
    localStorage.setItem('piano-show-note-names', String(showNoteNames));
  }, [showNoteNames]);
  useEffect(() => { localStorage.setItem('piano-docked-keyboard', String(dockedKeyboard)); }, [dockedKeyboard]);
  useEffect(() => { localStorage.setItem('piano-focus-mode', String(focusMode)); }, [focusMode]);
  useEffect(() => { if (tab !== 'Practicar' && focusMode) setFocusMode(false); }, [tab, focusMode]);
  useEffect(() => {
    if (!headerMenuOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setHeaderMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setHeaderMenuOpen(false); };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [headerMenuOpen]);
  useEffect(() => {
    if (!focusMode) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setFocusMode(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusMode]);
  useEffect(() => {
    localStorage.setItem('piano-welcome-dismissed', String(welcomeDismissed));
  }, [welcomeDismissed]);
  useEffect(() => {
    localStorage.setItem('piano-progress', JSON.stringify(progress));
  }, [progress]);
  useEffect(() => {
    localStorage.setItem('piano-custom-scores', JSON.stringify(custom));
  }, [custom]);
  useEffect(() => {
    localStorage.setItem('piano-generated-guides', JSON.stringify(generatedGuides));
  }, [generatedGuides]);

  useEffect(() => {
    if (!hydrated.current) return;
    setStateSynced(false);
    const timer = window.setTimeout(() => {
      void fetch('/api/state', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ progress, activeScoreId: score.id, customScores: custom, generatedGuides, welcomeDismissed }) })
        .then((response) => { if (!response.ok) throw new Error('State sync failed'); setLocalOnly(false); setStateSynced(true); })
        .catch(() => { setLocalOnly(true); setStateSynced(true); });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [progress, score.id, custom, generatedGuides, welcomeDismissed]);

  useEffect(() => {
    if (demoPlaying) demoPlayer.current?.setTempoPercent(tempo);
  }, [tempo, demoPlaying]);

  function stopDemo() {
    demoPlayer.current?.stop();
    setDemoPlaying(false);
    setDemoActivePitches([]);
  }

  function finish() {
    if (!running) return;
    const result = evaluatePerformance({ score, playedNotes: played.current, pedalEvents: pedals.current, mode, tempoPercent: tempo, handFilter: hand, loopRange: { startMeasure: loop[0], endMeasure: loop[1] } });
    setReport(result);
    setLessonProgress((items) => ({ ...items, [score.id]: { ...(items[score.id] ?? { hasHeardDemo: false, hasPracticedWait: false, hasPassedTempo: false }), hasPracticedWait: items[score.id]?.hasPracticedWait || mode === 'wait', hasPassedTempo: items[score.id]?.hasPassedTempo || (mode === 'tempo' && result.passed) } }));
    const updatedProgress = applyPerformanceToProgress(progress, result, score);
    setProgress(updatedProgress);
    setRunning(false);
    void requestTeacherDiagnosis(result, score, updatedProgress, scores).then((value) => { setDiagnosis(value); setTeacherOpen(true); });
    if (auto && result.passed && result.overallScore >= 90) setTempo((value) => Math.min(120, value + 5));
  }

  useEffect(() => {
    const removeStatus = manager.current.onStatusChange((value) => { statusRef.current = value; setStatus(value); if (value.source === 'microphone') setMicActive(value.connected); });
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
    audio.current.unlock();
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

  async function toggleMic() {
    if (micActive) manager.current.stopMicrophone();
    else await manager.current.connectMicrophone();
  }

  async function handleStartWithMic() {
    if (running && micActive) {
      start();
      return;
    }
    if (!micActive) {
      await toggleMic();
      if (!statusRef.current?.connected) {
        setError(statusRef.current?.message ?? 'No se pudo activar el micrófono. Comprueba los permisos del navegador.');
        return;
      }
    }
    if (!running) start();
  }

  function virtualNote(pitch: number, on: boolean) {
    audio.current.unlock();
    if (on) manager.current.emitVirtualNoteOn(pitch);
    else manager.current.emitVirtualNoteOff(pitch);
  }

  function toggleDemo() {
    audio.current.unlock();
    if (demoPlaying) {
      stopDemo();
      return;
    }
    if (running) reset();
    setLessonProgress((items) => ({ ...items, [score.id]: { ...(items[score.id] ?? { hasHeardDemo: false, hasPracticedWait: false, hasPassedTempo: false }), hasHeardDemo: true } }));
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

  function handleGenerateLesson(style: GeneratedLessonStyle = 'auto') {
    const count = custom.filter((item) => item.moduleId === 'generated').length;
    const generated = generateAdaptiveLesson({ progress, style, generationNumber: count + 1 });
    const selected = generated.score;
    setCustom((items) => [selected, ...items]);
    setGeneratedGuides((items) => ({ ...items, [selected.id]: generated.guide }));
    stopDemo();
    if (running) reset();
    audio.current.stopAll();
    setScore(selected);
    setLoop([1, selected.totalMeasures]);
    setStep(0);
    tracker.current = undefined;
    setTeacherOpen(false);
    setTab('Practicar');
  }

  function handleToggleLessonCompleted(scoreId: string) {
    setProgress((current) => ({
      ...current,
      completedScoreIds: current.completedScoreIds.includes(scoreId)
        ? current.completedScoreIds.filter((id) => id !== scoreId)
        : [...new Set([...current.completedScoreIds, scoreId])],
    }));
  }

  function handleDeleteGeneratedLesson(scoreId: string) {
    setCustom((items) => items.filter((item) => item.id !== scoreId || item.moduleId !== 'generated'));
    setGeneratedGuides((items) => { const { [scoreId]: _deleted, ...remaining } = items; return remaining; });
    setLessonProgress((items) => { const { [scoreId]: _deleted, ...remaining } = items; return remaining; });
    if (score.id === scoreId) {
      const next = custom.find((item) => item.id !== scoreId && item.moduleId === 'generated');
      selectScore(next ?? ALL_SCORES[0]);
    }
  }

  function selectScore(selected: ScoreData, options?: { mode?: PracticeMode; tempo?: number }) {
    stopDemo();
    if (running) reset();
    setScore(selected);
    setLoop([1, selected.totalMeasures]);
    setStep(0);
    if (options?.mode) setMode(options.mode);
    if (options?.tempo !== undefined) setTempo(options.tempo);
    setTab('Practicar');
  }

  const tabs: { label: StudioTab; Icon: typeof Music }[] = [
    { label: 'Cursos', Icon: GraduationCap },
    { label: 'Practicar', Icon: Music },
    { label: 'Gimnasio', Icon: Zap },
  ];

  return (
    <main className={`min-h-screen bg-[#f6f1e7] text-stone-900 ${focusMode && tab === 'Practicar' ? 'focus-mode-active' : ''}`}>
      {!(tab === 'Practicar' && focusMode) && <header ref={headerRef} className="studio-header sticky top-0 z-30 border-b border-[#e2d5c1] bg-[#faf6ee]/95 px-3 backdrop-blur-xl sm:px-4 md:px-8">
        <div className="studio-header-row relative mx-auto flex max-w-[1600px] items-center justify-between gap-2">
          <nav className="flex min-w-0 items-center gap-1 overflow-x-auto" aria-label="Navegación principal">
            {tabs.map(({ label, Icon }) => <button key={label} type="button" onClick={() => setTab(label)} className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition sm:text-sm ${tab === label ? 'bg-[#e8decb] text-stone-900 shadow-sm' : 'bg-[#efe7da] text-slate-600 hover:bg-stone-200'}`}><Icon size={16} />{label}</button>)}
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button type="button" onClick={() => setTeacherOpen(true)} className="relative min-h-10 rounded-full border border-[#e2d5c1] bg-[#efe7da] px-3 py-2 text-xs font-semibold text-stone-800 sm:text-sm">Profesor IA{diagnosis && !teacherOpen && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-500" aria-label="Nuevo diagnóstico"/>}</button>
            <button type="button" onClick={() => setHeaderMenuOpen((open) => !open)} className="inline-flex min-h-10 items-center gap-1 rounded-full border border-[#e2d5c1] bg-[#efe7da] px-3 py-2 text-xs font-semibold text-stone-800" aria-expanded={headerMenuOpen} aria-label="Estado del estudio">Info<ChevronDown size={14} className={headerMenuOpen ? 'rotate-180 transition-transform' : 'transition-transform'} /></button>
            <span aria-label={`Versión ${APP_VERSION}`} className="rounded-full border border-[#dcccb4] bg-[#f1e9dc] px-2 py-1.5 font-mono text-[10px] font-bold text-amber-900 sm:text-xs">{APP_VERSION}</span>
          </div>
          {headerMenuOpen && <section className="studio-status-popover absolute right-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-[#e2d5c1] bg-[#fffdf9] p-4 text-sm text-stone-800 shadow-xl" aria-label="Estado del estudio">
            <p className="text-xs font-black uppercase tracking-[.18em] text-amber-800">Piano Return Studio</p>
            <p className="mt-1 truncate font-semibold" title={score.title}>{score.title}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <span className="rounded-lg bg-[#f6f1e7] px-3 py-2">{stateSynced ? (localOnly ? 'Guardado en dispositivo ✓' : 'Guardado ✓') : 'Guardando…'}</span>
              <span className="rounded-lg bg-[#f6f1e7] px-3 py-2 font-semibold text-amber-900">{progress.currentLevelLabel}</span>
              <span className="col-span-2 rounded-lg bg-[#f6f1e7] px-3 py-2">{progress.completedScoreIds.length}/{ALL_SCORES.length} partituras</span>
            </div>
          </section>}
        </div>
      </header>}
      {error && <div role="alert" className="mx-auto mt-4 max-w-7xl rounded-xl bg-rose-400/15 p-4 text-rose-200">{error}<button onClick={() => setError('')} className="ml-4 underline">Cerrar</button></div>}

      {tab === 'Practicar' && <div className={`mx-auto max-w-[1600px] ${focusMode ? 'focus-practice-shell' : 'space-y-4 p-4 lg:p-8'}`}>
        {!focusMode && progress.completedScoreIds.length === 0 && !welcomeDismissed && <section className="relative rounded-2xl border border-[#e2d5c1] bg-[#fffdf9] p-5 pr-14 text-slate-800 shadow-sm"><button type="button" aria-label="Cerrar bienvenida" onClick={() => { localStorage.setItem('piano-welcome-dismissed', 'true'); setWelcomeDismissed(true); }} className="absolute right-3 top-3 rounded-lg bg-[#e8decb] px-3 py-2">✕</button><h2 className="text-xl font-black">¡Bienvenido de vuelta al piano! Elegí cómo arrancar tu primera sesión:</h2><div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => { const selected = scores.find((item) => item.id === 'c1-hanon-virtuoso'); if (selected) selectScore(selected); localStorage.setItem('piano-welcome-dismissed', 'true'); setWelcomeDismissed(true); }} className="rounded-xl bg-amber-800 px-4 py-3 font-bold text-white">Empezar por Curso 1 (Retorno guiado)</button><button type="button" onClick={() => { const selected = scores.find((item) => item.id === 'c2-corsair-main'); if (selected) selectScore(selected); localStorage.setItem('piano-welcome-dismissed', 'true'); setWelcomeDismissed(true); }} className="rounded-xl bg-sky-700 px-4 py-3 font-bold text-white">Arrancar con El Corsario en 6/8 (Épico)</button></div><p className="mt-3 text-sm">Sin cable: tocá Micrófono arriba. Con cable USB-B: Ajustes → Conectar USB MIDI.</p></section>}
        <section className={`min-w-0 ${focusMode ? 'space-y-2' : 'space-y-5'}`}>
          {!focusMode && <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
            <div className="flex items-center gap-3"><span className="rounded-full bg-sky-300/10 px-3 py-1 text-xs text-sky-200">{score.moduleId === 'generated' ? 'Entrenamiento Infinito' : COURSES.find((course) => course.scoreIds.includes(score.id))?.title ?? 'Partitura'}</span><h2 className="text-lg font-bold">{score.title}</h2></div>
            <div className="flex flex-wrap items-center gap-3"><div className="flex items-center gap-3 rounded-2xl bg-[#241d18] px-4 py-3 text-amber-50"><span className={`h-3 w-3 rounded-full ${running && mode === 'tempo' && beatPulse ? 'bg-amber-300 shadow-[0_0_16px_4px_rgba(252,211,77,.6)]' : 'bg-amber-300/60'}`} /><strong>{Math.round(score.tempoBpm * tempo / 100)} BPM</strong></div><span title="Tiempo estimado para dominarla" className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900"><Clock3 size={14}/>{getEstimatedPracticeTime(score)}</span>{(() => { const courseIndex = COURSES.findIndex((course) => course.scoreIds.includes(score.id)); const course = COURSES[courseIndex]; if (!course) return score.moduleId === 'generated' ? <><button onClick={() => handleGenerateLesson('auto')} className="rounded-xl bg-sky-700 px-4 py-3 text-sm font-bold text-white">Nuevo reto a medida →</button><button type="button" onClick={() => handleDeleteGeneratedLesson(score.id)} className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-800 transition hover:bg-rose-100"><Trash2 className="mr-2 inline" size={16}/>Eliminar lección</button></> : null; const scoreIndex = course.scoreIds.indexOf(score.id); const nextId = course.scoreIds[scoreIndex + 1] ?? COURSES[courseIndex + 1]?.scoreIds[0]; const next = scores.find((item) => item.id === nextId); return <><span className="rounded-full border border-[#e2d5c1] bg-[#e8decb] px-3 py-2 text-xs font-semibold text-slate-800">Curso {course.order} · {course.title}</span>{next ? <button onClick={() => selectScore(next)} className="rounded-xl bg-sky-700 px-4 py-3 text-sm font-bold text-white">Siguiente lección →</button> : <button onClick={() => handleGenerateLesson('auto')} className="rounded-xl bg-sky-700 px-4 py-3 text-sm font-bold text-white">Nuevo reto a medida →</button>}</>; })()}<button type="button" aria-pressed={progress.completedScoreIds.includes(score.id)} onClick={() => handleToggleLessonCompleted(score.id)} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${progress.completedScoreIds.includes(score.id) ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800' : 'border-emerald-700/40 bg-emerald-50/70 text-emerald-900 hover:border-emerald-700 hover:bg-emerald-100'}`}><CheckCircle2 size={16}/>{progress.completedScoreIds.includes(score.id) ? 'Lección hecha ✓' : 'Marcar como hecha'}</button></div>
          </div>}
          {!focusMode && <LessonBriefCard score={score} guideOverride={generatedGuides[score.id]} />}
          {!focusMode && <PracticeControls running={running} onStart={start} onStartWithMic={() => void handleStartWithMic()} baseBpm={score.tempoBpm} onReset={reset} demoPlaying={demoPlaying} onToggleDemo={toggleDemo} viewMode={viewMode} setViewMode={setViewMode} mode={mode} setMode={setMode} hand={hand} setHand={setHand} tempo={tempo} setTempo={setTempo} auto={auto} setAuto={setAuto} metronome={metronome} setMetronome={setMetronome} loop={loop} maxMeasure={score.totalMeasures} setLoop={setLoop} connectMidi={() => void manager.current.connectWebMidi()} connectBridge={() => manager.current.connectWebSocket(`ws://${location.hostname}:3001/ws/midi`)} micActive={micActive} onToggleMic={toggleMic} status={status} lan={lan} showNoteNames={showNoteNames} onToggleNoteNames={() => setShowNoteNames((value) => !value)} />}
          {!focusMode && <LessonStepper hasHeardDemo={lessonProgress[score.id]?.hasHeardDemo ?? false} hasPracticedWait={lessonProgress[score.id]?.hasPracticedWait ?? false} hasPassedTempo={lessonProgress[score.id]?.hasPassedTempo ?? false} hasDiagnosis={Boolean(diagnosis)} micActive={micActive} hand={hand} onPlayDemo={toggleDemo} onStartWait={() => { setMode('wait'); start(); }} onStartTempo={() => { setMode('tempo'); if (tempo >= 100) setTempo(80); start(); }} onOpenTeacher={() => setTeacherOpen(true)} onSetRightHand={() => setHand('right')} />}
          {viewMode !== 'falling' && <SheetMusicViewer score={score} step={step} loop={loop} currentExpected={currentExpectedNotes} isDemoPlaying={demoPlaying} showNoteNames={showNoteNames} onToggleNoteNames={() => setShowNoteNames((value) => !value)} focusMode={focusMode} onToggleFocusMode={() => setFocusMode((value) => !value)} currentBeat={currentBeat} hand={hand} onChangeHand={setHand} running={running} demoPlaying={demoPlaying} micActive={micActive} tempoPercent={tempo} effectiveBpm={Math.round(score.tempoBpm * tempo / 100)} mode={mode} onChangeMode={setMode} onChangeTempo={setTempo} onStartWithMic={() => void handleStartWithMic()} onTogglePractice={running ? reset : start} onToggleDemo={toggleDemo} />}
          {viewMode !== 'sheet' && <FallingNotesCanvas notes={score.expectedNotes.filter((note) => hand === 'both' || note.hand === hand || note.hand === 'both')} currentBeat={currentBeat} active={running || demoPlaying} />}
          <VirtualKeyboard pressed={pressed} expected={currentExpectedNotes} demoPitches={demoActivePitches} sustain={sustain} onNote={virtualNote} onSustain={(down) => manager.current.emitVirtualSustain(down)} docked={dockedKeyboard} collapsed={keyboardCollapsed} onToggleDock={() => setDockedKeyboard((value) => !value)} onToggleCollapse={() => setKeyboardCollapsed((value) => !value)} />
        </section>
      </div>}
      {teacherOpen && <div className="fixed inset-0 z-50 flex justify-end bg-black/60" role="dialog" aria-modal="true" aria-label="Profesor IA"><div className="h-full w-full max-w-xl overflow-y-auto border-l border-[#e2d5c1] bg-[#fffdf9] p-4 text-slate-900 shadow-2xl"><button className="mb-4 rounded-lg bg-[#efe7da] px-4 py-2 text-slate-800" onClick={() => setTeacherOpen(false)}>✕ Cerrar</button><TeacherPanel progress={progress} report={report} diagnosis={diagnosis} score={score} onApply={() => { const recommended = scores.find((item) => item.id === diagnosis?.nextRecommendedScoreId); if (recommended) selectScore(recommended, { mode: diagnosis?.recommendedMode, tempo: diagnosis?.recommendedTempoPercent }); }} onChat={(message) => sendTeacherChat(message, progress, { currentScore: score, lastReport: report })} onGenerateNext={() => handleGenerateLesson('auto')} /></div></div>}
      {tab === 'Cursos' && <CurriculumView progress={progress} scores={scores} onToggleCompleted={handleToggleLessonCompleted} onGenerateLesson={handleGenerateLesson} onSelect={selectScore} onImport={(item) => setCustom((items) => [...items.filter((existing) => existing.id !== item.id), item])} onError={setError} onDeleteGenerated={handleDeleteGeneratedLesson} />}
      {tab === 'Gimnasio' && <GymView pressedPitches={pressed} lastNoteOn={lastNoteOn} onVirtualNote={virtualNote} sustain={sustain} onVirtualSustain={(down) => manager.current.emitVirtualSustain(down)} showNoteNames={showNoteNames} onToggleNoteNames={() => setShowNoteNames((value) => !value)} />}
    </main>
  );
}
