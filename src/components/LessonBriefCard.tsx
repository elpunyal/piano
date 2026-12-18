import { useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import { getLessonGuide } from '../curriculum/lessonGuides';
import type { ScoreData } from '../types/music';

export default function LessonBriefCard({ score }: { score: ScoreData }) {
  const [open, setOpen] = useState(false);
  const guide = getLessonGuide(score);
  return <section className="rounded-2xl border border-amber-300/20 bg-slate-900/80 p-5 shadow-xl backdrop-blur-md">
    <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
      <span className="flex items-center gap-3"><BookOpen className="text-amber-400" /><span><b className="text-amber-200">📖 Guía rápida de esta lección (técnica, digitación y pedal)</b><small className="ml-2 text-slate-400">{open ? guide.subtitle : '— Ver guía'}</small></span></span><ChevronDown className={`transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
      {[['Objetivo técnico', guide.techniqueFocus], ['Teoría', guide.theoryNote], ['Digitación clave', guide.fingeringTip], ['Truco de pedal', guide.pedalTip], ['Error típico a evitar', guide.commonMistake]].map(([label, text]) => <p key={label} className="rounded-xl bg-slate-950/70 p-3"><b className="mb-1 block text-amber-300">{label}</b><span className="text-slate-300">{text}</span></p>)}
      <div className="rounded-xl bg-slate-950/70 p-3 sm:col-span-2"><b className="text-amber-300">Rutina en 3 pasos</b><ol className="mt-2 grid gap-2 sm:grid-cols-3">{guide.steps.map((step, index) => <li key={step} className="text-slate-300"><span className="mr-2 text-amber-400">0{index + 1}</span>{step}</li>)}</ol></div>
    </div>}
  </section>;
}
