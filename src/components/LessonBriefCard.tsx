import { useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import { getLessonGuide } from '../curriculum/lessonGuides';
import type { LessonGuide } from '../curriculum/lessonGuides';
import type { ScoreData } from '../types/music';

export default function LessonBriefCard({ score, guideOverride }: { score: ScoreData; guideOverride?: LessonGuide }) {
  const [open, setOpen] = useState(false);
  const guide = guideOverride ?? getLessonGuide(score);
  return <section className="rounded-2xl border border-[#e8decb] bg-[#efe7da] p-5 text-slate-800 shadow-sm">
    <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
      <span className="flex items-center gap-3"><BookOpen className="text-amber-700" /><span><b className="text-amber-900">{open ? 'Guía rápida de esta lección' : 'Ver guía'}</b>{!open && <span className="sr-only">Guía rápida de esta lección</span>}{open && <small className="ml-2 text-slate-600">{guide.subtitle}</small>}</span></span><ChevronDown className={`transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && <ul className="mt-4 space-y-2 rounded-xl border border-[#e8decb] bg-[#f5efe5] p-4 text-sm text-slate-700">
      <li><b className="text-amber-800">Objetivo:</b> {guide.techniqueFocus}</li>
      <li><b className="text-amber-800">Digitación:</b> {guide.fingeringTip}</li>
      <li><b className="text-amber-800">Pedal:</b> {guide.pedalTip}</li>
      <li><b className="text-amber-800">Ojo con:</b> {guide.commonMistake}</li>
    </ul>}
  </section>;
}
