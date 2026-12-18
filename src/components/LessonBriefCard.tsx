import { useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import { getLessonGuide } from '../curriculum/lessonGuides';
import type { LessonGuide } from '../curriculum/lessonGuides';
import type { ScoreData } from '../types/music';

export default function LessonBriefCard({ score, guideOverride }: { score: ScoreData; guideOverride?: LessonGuide }) {
  const [open, setOpen] = useState(false);
  const guide = guideOverride ?? getLessonGuide(score);
  return <section className="rounded-2xl border border-[#bdd0e3] bg-[#e4eef7] p-5 text-slate-800 shadow-sm">
    <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
      <span className="flex items-center gap-3"><BookOpen className="text-amber-700" /><span><b className="text-amber-900">📖 Guía rápida de esta lección (técnica, digitación y pedal)</b><small className="ml-2 text-slate-600">{open ? guide.subtitle : '— Ver guía'}</small></span></span><ChevronDown className={`transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
      {[['Objetivo técnico', guide.techniqueFocus], ['Teoría', guide.theoryNote], ['Digitación clave', guide.fingeringTip], ['Truco de pedal', guide.pedalTip], ['Error típico a evitar', guide.commonMistake]].map(([label, text]) => <p key={label} className="rounded-xl bg-[#bacce0] p-3"><b className="mb-1 block text-amber-800">{label}</b><span className="text-slate-700">{text}</span></p>)}
      <div className="rounded-xl bg-[#bacce0] p-3 sm:col-span-2"><b className="text-amber-800">Rutina en 3 pasos</b><ol className="mt-2 grid gap-2 sm:grid-cols-3">{guide.steps.map((step, index) => <li key={step} className="text-slate-700"><span className="mr-2 text-amber-700">0{index + 1}</span>{step}</li>)}</ol></div>
    </div>}
  </section>;
}
