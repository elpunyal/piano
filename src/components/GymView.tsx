import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, Music2, RotateCcw, Sparkles } from 'lucide-react';
import VirtualKeyboard from './VirtualKeyboard';
import { formatSpanishPitchLabel } from '../core/notation/noteLabels';
import { checkChordAnswer, formatSpanishNoteName, generateChordChallenge, generateSightReadingChallenge } from '../core/drills/SightReadingDrill';

export interface GymViewProps {
  pressedPitches: number[];
  lastNoteOn: { pitch: number; timestamp: number } | null;
  onVirtualNote: (pitch: number, on: boolean) => void;
  sustain: boolean;
  onVirtualSustain: (down: boolean) => void;
  showNoteNames?: boolean;
  onToggleNoteNames?: () => void;
}

const staffLines = [34, 46, 58, 70, 82];

function ChordStaff({ pitches }: { pitches: number[] }) {
  return <svg viewBox="0 0 280 112" role="img" aria-label="Acorde en pentagrama" className="w-full max-w-xl rounded-2xl bg-[#fffdf8] p-3 shadow-sm">
    {staffLines.map((line) => <line key={line} x1="30" x2="258" y1={line} y2={line} className="stroke-slate-700" strokeWidth="1.5" />)}
    {pitches.map((pitch, index) => {
      const x = 70 + index * (190 / Math.max(1, pitches.length - 1));
      const y = 70 - (pitch - 60) * 2;
      return <g key={`${pitch}-${index}`}><ellipse cx={x} cy={y} rx="10" ry="7" transform={`rotate(-18 ${x} ${y})`} className="fill-slate-900"/><text x={x} y={y - 14} textAnchor="middle" className="gym-note-name" fontSize="11">{formatSpanishPitchLabel(pitch)}</text></g>;
    })}
  </svg>;
}

function Staff({ pitch, clef, staffPosition, showNoteNames = false }: { pitch: number; clef: 'treble' | 'bass'; staffPosition: number; showNoteNames?: boolean }) {
  const y = 58 - staffPosition * 6;
  const accidental = pitch % 12 === 1 || pitch % 12 === 3 || pitch % 12 === 6 || pitch % 12 === 8 || pitch % 12 === 10;
  return <svg viewBox="0 0 280 112" role="img" aria-label={`${clef === 'treble' ? 'Clave de Sol' : 'Clave de Fa'}, nota ${formatSpanishNoteName(pitch)}`} className="w-full max-w-xl rounded-2xl bg-[#fffdf8] p-3 shadow-sm">
    {staffLines.map((line) => <line key={line} x1="30" x2="258" y1={line} y2={line} className="stroke-slate-700" strokeWidth="1.5" />)}
    {Array.from({ length: Math.max(0, Math.floor((Math.abs(staffPosition) - 3) / 2) + 1) }, (_, index) => {
      const ledgerY = staffPosition > 0 ? 82 + (index + 1) * 12 : 34 - (index + 1) * 12;
      return <line key={index} x1="126" x2="174" y1={ledgerY} y2={ledgerY} className="stroke-slate-700" strokeWidth="1.5" />;
    })}
    <text x="38" y="76" className="fill-amber-700" fontSize="53" fontFamily="serif">{clef === 'treble' ? '𝄞' : '𝄢'}</text>
    {accidental && <text x="116" y={y + 6} className="fill-slate-600" fontSize="22">{[1, 3, 6, 8, 10].includes(pitch % 12) ? '♯' : '♭'}</text>}
    <ellipse cx="151" cy={y} rx="10" ry="7" transform={`rotate(-18 151 ${y})`} className="fill-slate-900 stroke-slate-700" strokeWidth="1.5" />
    <line x1="160" x2="160" y1={y} y2={y - 31} className="stroke-slate-700" strokeWidth="2" />
    {showNoteNames && <text x="151" y={y - 14} textAnchor="middle" className="gym-note-name" fontSize="11">{formatSpanishPitchLabel(pitch)}</text>}
  </svg>;
}

export default function GymView({ pressedPitches, lastNoteOn, onVirtualNote, sustain, onVirtualSustain, showNoteNames = false, onToggleNoteNames }: GymViewProps) {
  const [mode, setMode] = useState<'sight' | 'chord'>('sight');
  const [difficulty, setDifficulty] = useState<1 | 2 | 3>(2);
  const [clef, setClef] = useState<'treble' | 'bass' | 'grand'>('grand');
  const [challenge, setChallenge] = useState(() => generateSightReadingChallenge(2, 'grand'));
  const [chord, setChord] = useState(() => generateChordChallenge(2));
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [reaction, setReaction] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [showExample, setShowExample] = useState(false);
  const [startedAt, setStartedAt] = useState(Date.now());
  const chordCheck = useMemo(() => checkChordAnswer(chord, pressedPitches), [chord, pressedPitches]);

  function nextSight(previous = challenge.pitch) {
    setChallenge(generateSightReadingChallenge(difficulty, clef, previous));
    setStartedAt(Date.now());
    setFeedback('');
  }
  function nextChord() {
    setChord(generateChordChallenge(difficulty, chord.symbol));
    setFeedback('');
    setShowExample(false);
  }

  useEffect(() => {
    if (mode !== 'sight' || !lastNoteOn) return;
    setAttempts((value) => value + 1);
    if (lastNoteOn.pitch === challenge.pitch) {
      const duration = Math.max(0, lastNoteOn.timestamp - startedAt);
      setReaction(duration);
      setCorrect((value) => value + 1);
      setStreak((value) => { const updated = value + 1; setBest((record) => Math.max(record, updated)); return updated; });
      setFeedback(`¡Exacto! ${challenge.spanishName} · ${duration} ms`);
      const timer = window.setTimeout(() => nextSight(challenge.pitch), 850);
      return () => window.clearTimeout(timer);
    }
    setStreak(0);
    setFeedback(`Era ${challenge.spanishName} — pista: ${challenge.hint}`);
  }, [lastNoteOn, challenge, mode]);

  useEffect(() => {
    if (mode !== 'chord' || !chordCheck.matched) return;
    setFeedback('¡Acorde perfecto! Escucha cómo encajan las notas.');
    const timer = window.setTimeout(nextChord, 650);
    return () => window.clearTimeout(timer);
  }, [chordCheck.matched, mode, chord]);

  const accuracy = attempts ? Math.round((correct / attempts) * 100) : 0;
  return <main className="mx-auto max-w-6xl space-y-6 p-4 text-slate-900 md:p-8">
    <p className="rounded-xl border border-[#e2d5c1] bg-[#fffdf9] px-4 py-3 text-sm text-slate-800">Rutina sugerida: 5 minutos de Lectura Relámpago + Acordes antes de ir a tus Cursos (funciona con micrófono, USB MIDI o táctil).</p>
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.25em] text-amber-700">Entrena jugando</p><h1 className="mt-2 text-3xl font-black md:text-4xl">Gimnasio musical</h1><p className="mt-2 text-slate-600">Retos infinitos de lectura y armonía, con tu teclado o al tacto.</p></div><div className="flex gap-2"><button onClick={() => setMode('sight')} className={`rounded-xl px-4 py-3 ${mode === 'sight' ? 'bg-amber-500 text-white' : 'bg-[#efe7da] text-slate-900'}`}><Music2 className="mr-2 inline" size={17}/>Lectura Relámpago</button><button onClick={() => setMode('chord')} className={`rounded-xl px-4 py-3 ${mode === 'chord' ? 'bg-amber-500 text-white' : 'bg-[#efe7da] text-slate-900'}`}>Acordes e Inversiones</button></div></header>
    <section className="grid gap-5 rounded-3xl border border-[#e2d5c1] bg-[#fffdf9] p-5 shadow-2xl md:grid-cols-[1.4fr_.6fr] md:p-8">
      <div className="space-y-5"><div className="flex flex-wrap gap-3"><button type="button" className="note-name-toggle" aria-pressed={showNoteNames} onClick={onToggleNoteNames}>Nombres en notas</button><label className="text-sm text-slate-600">Dificultad <select value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value) as 1 | 2 | 3)} className="ml-2 rounded-lg bg-[#efe7da] p-2 text-slate-900">{[1,2,3].map((n) => <option key={n}>{n}</option>)}</select></label>{mode === 'sight' && <label className="text-sm text-slate-600">Clave <select value={clef} onChange={(e) => { const value = e.target.value as typeof clef; setClef(value); setChallenge(generateSightReadingChallenge(difficulty, value)); setStartedAt(Date.now()); }} className="ml-2 rounded-lg bg-[#efe7da] p-2 text-slate-900"><option value="treble">Sol</option><option value="bass">Fa</option><option value="grand">Ambas</option></select></label>}</div>
      {mode === 'sight' ? <><Staff pitch={challenge.pitch} clef={challenge.clef} staffPosition={challenge.staffPosition} showNoteNames={showNoteNames}/><p className="text-sm text-slate-600">Lee la nota y tócala en tu teclado para revelar la respuesta.</p><div className="flex gap-2"><button onClick={() => nextSight()} className="rounded-xl bg-[#efe7da] px-4 py-2 text-slate-900"><RotateCcw className="mr-2 inline" size={16}/>Otra nota</button></div></> : <div className="rounded-3xl border border-[#e2d5c1] bg-[#efe7da] p-7 text-center"><p className="text-sm uppercase tracking-widest text-amber-700">Forma el acorde</p><div className="my-2 text-6xl font-black text-slate-900">{chord.symbol}</div><h2 className="text-xl text-slate-700">{chord.nameEs}</h2><p className="mx-auto mt-3 max-w-lg text-slate-600">{chord.explanationEs}</p><p className="mt-2 text-amber-700">{chord.inversionHint}</p><button onClick={() => setShowExample((value) => !value)} className="mt-5 rounded-xl border border-[#e2d5c1] px-4 py-2"><Eye className="mr-2 inline" size={16}/>{showExample ? 'Ocultar ejemplo' : 'Ver teclas de ejemplo'}</button>{showNoteNames && <ChordStaff pitches={chord.examplePitches}/>}{showExample && <p className="mt-3 font-mono text-amber-800">{chord.examplePitches.map(formatSpanishNoteName).join(' · ')}</p>}</div>}
      {feedback && <p role="status" className={`rounded-xl p-3 ${feedback.startsWith('¡') ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{feedback.startsWith('¡') && <CheckCircle2 className="mr-2 inline" size={18}/>} {feedback}</p>}</div>
      <aside className="grid grid-cols-2 gap-3 self-start">{[['Racha',streak],['Mejor racha',best],['Precisión',`${accuracy}%`],['Reacción',reaction === null ? '—' : `${reaction} ms`]].map(([label,value]) => <div key={String(label)} className="rounded-2xl border border-[#e2d5c1] bg-[#fffdf9] p-4"><p className="text-xs text-slate-600">{label}</p><strong className="mt-1 block text-2xl text-amber-800">{value}</strong></div>)}<p className="col-span-2 text-xs text-slate-600"><Sparkles className="mr-1 inline" size={14}/>La práctica constante hace visible el progreso.</p></aside>
    </section>
    <section className="rounded-3xl border border-[#e2d5c1] bg-[#efe7da] p-4 md:p-6"><div className="mb-3 flex items-center justify-between"><div><h2 className="font-bold">Tu teclado</h2><p className="text-xs text-slate-600">Toca las teclas; también puedes usar MIDI físico.</p></div></div><VirtualKeyboard pressed={pressedPitches} expected={[]} onNote={onVirtualNote} sustain={sustain} onSustain={onVirtualSustain}/></section>
  </main>;
}
