import { midiToNoteName } from '../types/music';
import type { ExpectedNote } from '../types/music';

export default function FallingNotesCanvas({ notes, currentBeat = 0, active = false }: { notes: ExpectedNote[]; currentBeat?: number; active?: boolean }) {
  const visible = notes.filter((note) => note.startBeat >= currentBeat - 1 && note.startBeat <= currentBeat + 8);
  return <section aria-label="Cascada de notas" className="relative h-48 overflow-hidden rounded-2xl border border-[#93adc5] bg-[#b2c4d6]/90">
    <div className="absolute inset-0 grid grid-cols-7 opacity-20">{Array.from({ length: 7 }, (_, index) => <i key={index} className="border-r border-[#93adc5]" />)}</div>
    <div className="absolute inset-x-0 bottom-8 z-10 h-1 bg-amber-300 shadow-[0_0_18px_4px_rgba(251,191,36,.65)]" />
    <svg viewBox="0 0 700 180" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" role="img" aria-label="Notas descendiendo hacia el teclado">
      {visible.map((note) => {
        const x = ((note.pitch - 36) / 48) * 700;
        const y = 145 - (note.startBeat - currentBeat) * 17;
        return <g key={note.id}>
          <rect x={x} y={Math.max(-20, y - note.durationBeats * 12)} width="12" height={Math.max(14, note.durationBeats * 12)} rx="5" fill={note.hand === 'left' ? '#7c3aed' : '#0284c7'} opacity=".88" />
          {note.durationBeats > 1 && <text x={x + 16} y={y - 4} fill="#1c1917" fontSize="11">{midiToNoteName(note.pitch)}</text>}
        </g>;
      })}
    </svg>
    {!active && <span className="absolute right-3 top-3 rounded-full bg-[#cedceb] px-3 py-1 text-xs text-slate-700">Cascada · vista previa</span>}
  </section>;
}
