import { useEffect, useRef, useState } from 'react';
import { OpenSheetMusicDisplay } from 'opensheetmusicdisplay';
import { Maximize2, Minimize2, Music2, Repeat2 } from 'lucide-react';
import type { ScoreData, ExpectedNote } from '../types/music';
import { annotateMusicXmlWithNoteNames } from '../core/notation/noteLabels';

type OsmdWithCursor = { Zoom: number; render: () => void; cursor: { show: () => void; reset: () => void; next: () => void; cursorElement?: HTMLElement; GNotesUnderCursor?: () => Array<{ getSVGGElement?: () => SVGElement; sourceNote?: { Length?: { RealValue?: number } } }> } };

export interface SheetMusicViewerProps {
  score: ScoreData;
  step: number;
  loop: [number, number];
  currentExpected?: ExpectedNote[];
  isDemoPlaying?: boolean;
  showNoteNames?: boolean;
  onToggleNoteNames?: () => void;
  focusMode?: boolean;
  onToggleFocusMode?: () => void;
  hand?: 'right' | 'left' | 'both';
  onChangeHand?: (hand: 'right' | 'left' | 'both') => void;
  running?: boolean;
  demoPlaying?: boolean;
  onTogglePractice?: () => void;
  onStartWithMic?: () => void;
  micActive?: boolean;
  onToggleDemo?: () => void;
  tempoPercent?: number;
  effectiveBpm?: number;
  currentBeat?: number;
  onChangeTempo?: (tempo: number) => void;
  mode?: 'wait' | 'tempo';
  onChangeMode?: (mode: 'wait' | 'tempo') => void;
}

export default function SheetMusicViewer({ score, step, loop, currentExpected: _currentExpected, isDemoPlaying: _isDemoPlaying = false, showNoteNames = false, onToggleNoteNames, focusMode = false, onToggleFocusMode, hand = 'both', onChangeHand, running = false, demoPlaying = false, onTogglePractice, onStartWithMic, micActive = false, onToggleDemo, tempoPercent, effectiveBpm, currentBeat, onChangeTempo, mode = 'wait', onChangeMode }: SheetMusicViewerProps) {
  const host = useRef<HTMLDivElement>(null);
  const [sheetZoom, setSheetZoom] = useState(() => { const saved = Number(localStorage.getItem('piano-sheet-zoom')); return Number.isFinite(saved) && saved >= 0.6 && saved <= 1.6 ? saved : 1; });
  useEffect(() => { localStorage.setItem('piano-sheet-zoom', String(sheetZoom)); }, [sheetZoom]);
  const sheetZoomRef = useRef(sheetZoom);
  sheetZoomRef.current = sheetZoom;
  const osmdRef = useRef<OsmdWithCursor | null>(null);
  const cursorStep = useRef(0);
  const renderedScoreId = useRef<string | null>(null);
  const prevBeat = useRef<number | undefined>(undefined);
  const heldNotesRef = useRef<Array<{ el: SVGElement; startBeat: number; endBeat: number }>>([]);

  const clearHeldNotes = () => {
    heldNotesRef.current.forEach(({ el }) => el.classList.remove('osmd-note-active'));
    heldNotesRef.current = [];
  };

  const syncActiveHighlight = (osmd: OsmdWithCursor, activeBeat?: number) => {
    try {
      heldNotesRef.current = heldNotesRef.current.filter((entry) => {
        if (activeBeat === undefined || activeBeat < entry.startBeat - 0.01 || activeBeat >= entry.endBeat - 0.01) {
          entry.el.classList.remove('osmd-note-active');
          return false;
        }
        entry.el.classList.add('osmd-note-active');
        return true;
      });
      osmd.cursor.GNotesUnderCursor?.().forEach((gNote) => {
        const el = gNote.getSVGGElement?.();
        if (!el) return;
        const realValue = gNote.sourceNote?.Length?.RealValue;
        const durationBeats = typeof realValue === 'number' && Number.isFinite(realValue) && realValue > 0
          ? realValue * (score.timeSignature.denominator || 4)
          : score.expectedNotes.find((note) => Math.abs(note.startBeat - (activeBeat ?? 0)) <= 0.01) ? 1 : 1;
        const startBeat = activeBeat ?? 0;
        el.classList.add('osmd-note-active');
        heldNotesRef.current = heldNotesRef.current.filter((entry) => entry.el !== el);
        heldNotesRef.current.push({ el, startBeat, endBeat: startBeat + durationBeats });
      });
    } catch { /* Cursor notes may be unavailable for an incomplete score. */ }
  };

  useEffect(() => {
    let cancelled = false;
    clearHeldNotes();
    prevBeat.current = undefined;
    const render = async () => {
      if (!host.current || typeof window === 'undefined') return;
      try {
        if (cancelled || !host.current) return;
        const osmd = new OpenSheetMusicDisplay(host.current, { autoResize: true, drawTitle: true, cursorsOptions: [{ type: 0, color: '#f59e0b', alpha: 0.35, follow: true }] });
        osmd.Zoom = sheetZoomRef.current;
        await osmd.load(showNoteNames ? annotateMusicXmlWithNoteNames(score.musicXml) : score.musicXml);
        if (cancelled) return;
        osmd.Zoom = sheetZoomRef.current;
        osmd.render();
        if (cancelled) return;
        const cursorOsmd = osmd as unknown as OsmdWithCursor;
        osmdRef.current = cursorOsmd;
        cursorStep.current = 0;
        renderedScoreId.current = score.id;
        try {
          cursorOsmd.cursor.show();
          cursorOsmd.cursor.reset();
          for (let index = 0; index < step; index++) cursorOsmd.cursor.next();
          cursorStep.current = step;
          syncActiveHighlight(cursorOsmd);
        } catch { /* OSMD cursor may be unavailable for an incomplete score. */ }
      } catch { /* Keep the studio usable in jsdom and for malformed MusicXML. */ }
    };
    osmdRef.current = null;
    renderedScoreId.current = null;
    void render();
    return () => {
      cancelled = true;
      osmdRef.current = null;
      try { host.current?.replaceChildren(); } catch { /* DOM APIs may be incomplete in jsdom. */ }
    };
  }, [score.id, score.musicXml, showNoteNames]);

  useEffect(() => {
    const osmd = osmdRef.current;
    if (!osmd) return;
    const preserve = cursorStep.current;
    clearHeldNotes();
    try {
      osmd.Zoom = sheetZoom;
      osmd.render();
      osmd.cursor.show();
      osmd.cursor.reset();
      for (let index = 0; index < preserve; index++) osmd.cursor.next();
      cursorStep.current = preserve;
      syncActiveHighlight(osmd);
    } catch { /* Cursor unavailable for incomplete scores. */ }
  }, [sheetZoom]);

  useEffect(() => {
    const osmd = osmdRef.current;
    if (!osmd) return;
    try {
      osmd.cursor.show();
      const targetBeat = demoPlaying && currentBeat !== undefined ? currentBeat : score.expectedNotes[step]?.startBeat;
      const targetStep = targetBeat === undefined ? step : score.expectedNotes.filter((note) => note.startBeat < targetBeat - 0.01).reduce((beats, note) => beats.add(note.startBeat), new Set<number>()).size;
      if (renderedScoreId.current !== score.id || targetStep < cursorStep.current || (targetBeat !== undefined && prevBeat.current !== undefined && targetBeat < prevBeat.current)) {
        clearHeldNotes();
        osmd.cursor.reset();
        cursorStep.current = 0;
        renderedScoreId.current = score.id;
      }
      while (cursorStep.current < targetStep) {
        osmd.cursor.next();
        cursorStep.current++;
      }
      syncActiveHighlight(osmd, targetBeat);
      prevBeat.current = targetBeat;
    } catch { /* Keep the UI usable if OSMD cannot move its cursor. */ }
  }, [step, score.id, currentBeat, demoPlaying, score.expectedNotes]);

  return (
    <section className="sheet-card bg-[#fffdf8] text-slate-900 border-[#dfd1bc] shadow-sm" aria-label="Partitura">
      <header className="sheet-header">
        {!focusMode && <div className="sheet-title"><span className="sheet-icon"><Music2 size={18} /></span><div><span className="sheet-kicker">PARTITURA DE CONCIERTO</span><h2>{score.title}</h2><p>{score.composer}</p></div></div>}
        <div className="sheet-meta">{focusMode && onChangeHand && <div className="segmented-control sheet-hand-selector" role="group" aria-label="Selección de manos"><button type="button" className={hand === 'right' ? 'selected' : ''} aria-label="Solo mano derecha" aria-pressed={hand === 'right'} onClick={() => onChangeHand('right')}>MD</button><button type="button" className={hand === 'left' ? 'selected' : ''} aria-label="Solo mano izquierda" aria-pressed={hand === 'left'} onClick={() => onChangeHand('left')}>MI</button><button type="button" className={hand === 'both' ? 'selected' : ''} aria-label="Ambas manos" aria-pressed={hand === 'both'} onClick={() => onChangeHand('both')}>Ambas</button></div>}<span className="sheet-meta-pill">{score.keySignature}</span><span className="sheet-meta-pill">{score.timeSignature.numerator}/{score.timeSignature.denominator}</span><span className="loop-pill"><Repeat2 size={13} /> Compases {loop[0]}–{loop[1]}</span><button type="button" className="note-name-toggle" aria-pressed={showNoteNames} onClick={onToggleNoteNames}>Nombres en notas</button><div className="sheet-zoom-controls"><button type="button" aria-label="Reducir partitura" disabled={sheetZoom <= 0.6} onClick={() => setSheetZoom((zoom) => Math.max(0.6, Math.round((zoom - 0.1) * 10) / 10))}>−</button><button type="button" aria-label="Restablecer zoom" onClick={() => setSheetZoom(1)}>{Math.round(sheetZoom * 100)}%</button><button type="button" aria-label="Ampliar partitura" disabled={sheetZoom >= 1.6} onClick={() => setSheetZoom((zoom) => Math.min(1.6, Math.round((zoom + 0.1) * 10) / 10))}>+</button></div>{focusMode && <>{onChangeMode && <div className="segmented-control focus-mode-selector" role="group" aria-label="Modo de práctica"><button type="button" className={mode === 'wait' ? 'selected' : ''} aria-pressed={mode === 'wait'} onClick={() => onChangeMode('wait')}>Espera</button><button type="button" className={mode === 'tempo' ? 'selected' : ''} aria-pressed={mode === 'tempo'} onClick={() => onChangeMode('tempo')}>Tempo</button></div>}{onChangeTempo && tempoPercent !== undefined && effectiveBpm !== undefined && <div className="tempo-stepper focus-tempo-stepper" role="group" aria-label="Velocidad del piano"><button type="button" aria-label="Reducir velocidad" disabled={tempoPercent <= 40} onClick={() => onChangeTempo(Math.max(40, tempoPercent - 5))}>−</button><button type="button" className="tempo-stepper-readout" aria-label="Restablecer velocidad" onClick={() => onChangeTempo(100)}>{tempoPercent}% · {effectiveBpm} BPM</button><button type="button" aria-label="Aumentar velocidad" disabled={tempoPercent >= 130} onClick={() => onChangeTempo(Math.min(130, tempoPercent + 5))}>+</button></div>}<button type="button" className="focus-quick-action" onClick={onTogglePractice}>{running ? 'Pausar' : 'Practicar'}</button><button type="button" className={`focus-quick-action listen-practice-button ${running && micActive ? 'is-listening' : ''}`} onClick={onStartWithMic} aria-pressed={Boolean(running && micActive)}>{running && micActive ? <><span className="listening-dot"/>Escuchando…</> : 'Escuchar y tocar'}</button><button type="button" className="focus-quick-action" onClick={onToggleDemo}>{demoPlaying ? 'Parar Demo' : 'Demo'}</button></>}<button type="button" className="focus-toggle" aria-pressed={focusMode} onClick={onToggleFocusMode}>{focusMode ? <Minimize2 size={15}/> : <Maximize2 size={15}/>} {focusMode ? 'Mostrar cabecera' : 'Solo partitura'}</button></div>
      </header>
      <div className="osmd-sheet-frame">
        <div ref={host} className="osmd-sheet" aria-label="Partitura musical" />
      </div>
    </section>
  );
}
