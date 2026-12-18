import { useEffect, useRef } from 'react';
import { Music2, Repeat2 } from 'lucide-react';
import { formatSpanishNoteName } from '../core/drills/SightReadingDrill';
import type { ScoreData, ExpectedNote } from '../types/music';

type OsmdWithCursor = { cursor: { show: () => void; reset: () => void; next: () => void } };

export interface SheetMusicViewerProps {
  score: ScoreData;
  step: number;
  loop: [number, number];
  currentExpected?: ExpectedNote[];
  isDemoPlaying?: boolean;
}

export default function SheetMusicViewer({ score, step, loop, currentExpected, isDemoPlaying = false }: SheetMusicViewerProps) {
  const host = useRef<HTMLDivElement>(null);
  const osmdRef = useRef<OsmdWithCursor | null>(null);
  const cursorStep = useRef(0);
  const renderedScoreId = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      if (!host.current || typeof window === 'undefined') return;
      try {
        const { OpenSheetMusicDisplay } = await import('opensheetmusicdisplay');
        if (cancelled || !host.current) return;
        const osmd = new OpenSheetMusicDisplay(host.current, { autoResize: true, drawTitle: true });
        await osmd.load(score.musicXml);
        if (cancelled) return;
        await osmd.render();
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
  }, [score.id, score.musicXml]);

  useEffect(() => {
    const osmd = osmdRef.current;
    if (!osmd) return;
    try {
      osmd.cursor.show();
      if (step === 0 || renderedScoreId.current !== score.id || step < cursorStep.current) {
        osmd.cursor.reset();
        cursorStep.current = 0;
        renderedScoreId.current = score.id;
      }
      while (cursorStep.current < step) {
        osmd.cursor.next();
        cursorStep.current++;
      }
    } catch { /* Keep the UI usable if OSMD cannot move its cursor. */ }
  }, [step, score.id]);

  const notes = currentExpected ?? score.expectedNotes.filter((note, index) => {
    const beat = score.expectedNotes[step]?.startBeat ?? 0;
    return index >= step && note.startBeat === beat;
  }).slice(0, 5);
  const measure = notes[0]?.measure ?? score.expectedNotes[step]?.measure ?? score.totalMeasures;

  return (
    <section className="sheet-card bg-[#d5e1ed] text-slate-900 border-[#9cb4ca] shadow-sm" aria-label="Partitura">
      <header className="sheet-header">
        <div className="sheet-title"><span className="sheet-icon"><Music2 size={18} /></span><div><span className="sheet-kicker">PARTITURA DE CONCIERTO</span><h2>{score.title}</h2><p>{score.composer}</p></div></div>
        <div className="sheet-meta"><span className="sheet-meta-pill">{score.keySignature}</span><span className="sheet-meta-pill">{score.timeSignature.numerator}/{score.timeSignature.denominator}</span><span className="loop-pill"><Repeat2 size={13} /> Compases {loop[0]}–{loop[1]}</span></div>
      </header>
      <div className="sheet-notes-panel">
        <div className="sheet-notes-heading"><span>Próximas notas</span><small>{isDemoPlaying ? 'Escuchando demo' : `Compás ${measure}`}</small></div>
        <div className="sheet-notes">
          {notes.length ? notes.map((note) => (
            <span key={note.id} className={`note-pill ${note.hand === 'left' ? 'note-left' : 'note-right'}`}>
              <span>{formatSpanishNoteName(note.pitch)}</span>
              <small>{note.hand === 'left' ? 'MI' : 'MD'}</small>
              {note.fingering !== undefined && <b>{note.fingering}</b>}
            </span>
          )) : <span className="sheet-finished">Fin de la pieza</span>}
        </div>
      </div>
      <div ref={host} className="osmd-sheet" aria-label="Partitura musical" />
    </section>
  );
}
