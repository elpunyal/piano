import { Check, Circle } from 'lucide-react';
import type { Hand } from '../types/music';

export interface LessonStepperProps {
  hasHeardDemo: boolean;
  hasPracticedWait: boolean;
  hasPassedTempo: boolean;
  hasDiagnosis: boolean;
  micActive: boolean;
  hand: Hand;
  onPlayDemo: () => void;
  onStartWait: () => void;
  onStartTempo: () => void;
  onOpenTeacher: () => void;
  onSetRightHand: () => void;
}

const labels = ['1. Escuchar Demo', '2. Aprender en Espera', '3. Fluidez a Tempo', '4. Revisar con Profesor'];

export default function LessonStepper(props: LessonStepperProps) {
  const complete = [props.hasHeardDemo, props.hasPracticedWait, props.hasPassedTempo, props.hasDiagnosis];
  const actions = [props.onPlayDemo, props.onStartWait, props.onStartTempo, props.onOpenTeacher];
  return <section aria-label="Pasos de la lección" className="space-y-3">
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {labels.map((label, index) => <li key={label}><button type="button" onClick={actions[index]} aria-current={index === 3 && props.hasDiagnosis ? 'step' : undefined} className={`flex h-full w-full items-center gap-2 rounded-xl border border-[#e2d5c1] px-3 py-3 text-left text-sm font-semibold text-slate-800 transition hover:bg-[#e8decb] ${index === 3 && props.hasDiagnosis ? 'bg-[#e8decb]' : 'bg-[#fffdf9]'}`}>
        {complete[index] ? <Check size={18} aria-label="Completado"/> : <Circle size={18} aria-hidden="true"/>}{label}
      </button></li>)}
    </ol>
    {props.micActive && props.hand === 'both' && <p className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e2d5c1] bg-[#e8decb] px-4 py-2 text-sm text-slate-800">Con micrófono te va a ir mucho mejor practicando una mano a la vez.<button type="button" onClick={props.onSetRightHand} className="rounded-lg bg-sky-700 px-3 py-2 font-semibold text-white">Practicar solo Mano Der.</button></p>}
  </section>;
}
