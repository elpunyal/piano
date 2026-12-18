import { useEffect, useRef } from 'react';
import type { ScoreData, ExpectedNote } from '../types/music';
import { midiToNoteName } from '../types/music';

type OsmdWithCursor = { cursor: { show: () => void; reset: () => void; next: () => void } };

export default function SheetMusicViewer({ score, step = 0, loop }: { score: ScoreData; step?: number; loop?: [number, number] }) {
  const host = useRef<HTMLDivElement>(null);
  const osmdRef = useRef<OsmdWithCursor | null>(null);
  const cursorStep = useRef(0);
  const renderedScoreId = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      if (!host.current || typeof window === 'undefined' || typeof SVGElement === 'undefined' ||
          typeof (SVGElement.prototype as SVGElement & { getBBox?: () => DOMRect }).getBBox !== 'function') return;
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
        } catch { /* OSMD cursor may be unavailable for an incomplete score */ }
      } catch { /* OSMD is optional in headless and malformed-score environments */ }
    };
    osmdRef.current = null;
    renderedScoreId.current = null;
    void render();
    return () => {
      cancelled = true;
      osmdRef.current = null;
      if (host.current) host.current.replaceChildren();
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
    } catch { /* Keep the UI usable if OSMD cannot move its cursor */ }
  }, [step, score.id]);

  const note = score.expectedNotes.filter(n => step === 0
    ? n.startBeat === 0
    : n.startBeat === score.expectedNotes[step - 1]?.startBeat).slice(0, 5);
  const measure = score.expectedNotes[step]?.measure ?? score.totalMeasures;
  return <section className="sheet-card"><div className="sheet-toolbar"><strong>Partitura · {score.keySignature} · {score.timeSignature.numerator}/{score.timeSignature.denominator}</strong>{loop && <span className="loop-pill">Bucle A–B · {loop[0]}–{loop[1]}</span>}</div><div className="sheet-notes">Próximas notas (Compás {measure}): {note.length ? note.map((n: ExpectedNote) => <span key={n.id} className="note-pill">{midiToNoteName(n.pitch)} <small>{n.hand === 'left' ? 'MI' : 'MD'}</small></span>) : <span>Fin de la pieza</span>}</div><div ref={host} className="osmd-sheet" aria-label="Partitura musical" /></section>;
}
