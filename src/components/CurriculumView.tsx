import { useRef } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock3, FileUp, LockKeyhole, Play, Sparkles } from 'lucide-react';
import type { ChangeEvent } from 'react';
import type { PracticeMode, ScoreData, StudentProgress } from '../types/music';
import { ALL_SCORES, CURRICULUM_MODULES } from '../curriculum/curriculumData';
import { buildDailyWorkout } from '../curriculum/lessonGuides';
import { importMidiFile, importMusicXml } from '../curriculum/scoreImporter';

export interface CurriculumViewProps {
  progress: StudentProgress;
  scores: ScoreData[];
  onSelect: (score: ScoreData, opts?: { mode?: PracticeMode; tempo?: number }) => void;
  onImport: (score: ScoreData) => void;
  onError: (message: string) => void;
}

const ranks = ['Intermedio Oxidado', 'Recuperando Fluidez', 'Nivel Piratas del Caribe', 'Musicalidad & Clásico', 'Más Allá / Virtuoso'];
const skillNames: Record<string, string> = { sight_reading: 'Lectura', rhythm: 'Ritmo', hand_independence: 'Independencia', pedal_dynamics: 'Pedal', velocity_agility: 'Agilidad' };

export default function CurriculumView({ progress, scores, onSelect, onImport, onError }: CurriculumViewProps) {
  const picker = useRef<HTMLInputElement>(null);
  const workout = buildDailyWorkout(progress, scores.length ? scores : ALL_SCORES);
  const diagnostic = ALL_SCORES.filter((score) => score.moduleId === 'diagnostic');
  const done = diagnostic.filter((score) => progress.completedScoreIds.includes(score.id)).length;
  const completed = progress.completedScoreIds.length;
  const activeRank = Math.min(4, Math.floor(completed / 3));

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const score = /\.mid(i)?$/i.test(file.name)
        ? importMidiFile(await file.arrayBuffer(), file.name)
        : importMusicXml(await file.text(), file.name);
      onImport(score);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'No se pudo importar la partitura.');
    }
    event.target.value = '';
  }

  function findScore(id: string) {
    return scores.find((score) => score.id === id) ?? ALL_SCORES.find((score) => score.id === id);
  }

  function ScoreCard({ score }: { score: ScoreData }) {
    const isDone = progress.completedScoreIds.includes(score.id);
    const mastery = progress.scoreBestResults[score.id] ?? 0;
    return <article className="group flex min-h-64 flex-col rounded-3xl border border-white/10 bg-white/[.045] p-5 transition hover:-translate-y-1 hover:border-amber-300/40 hover:bg-white/[.08]">
      <div className="flex items-center justify-between"><span className="text-amber-300" aria-label={`${score.difficulty} de 5 estrellas`}>{'★'.repeat(score.difficulty)}<span className="text-slate-600">{'☆'.repeat(5 - score.difficulty)}</span></span>{isDone && <span className="rounded-full bg-emerald-400/15 px-3 py-1 text-xs text-emerald-300"><CheckCircle2 className="mr-1 inline" size={14}/>Completada</span>}</div>
      <h3 className="mt-4 text-xl font-bold">{score.title}</h3><p className="mt-2 flex-1 text-sm leading-6 text-slate-400">{score.description}</p>
      <div className="mt-4 flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-indigo-400/15 px-3 py-1 text-indigo-200">{score.keySignature}</span><span className="rounded-full bg-sky-400/15 px-3 py-1 text-sky-200">{score.timeSignature.numerator}/{score.timeSignature.denominator}</span>{score.focusSkills.map((skill) => <span key={skill} className="rounded-full bg-white/10 px-3 py-1 text-slate-300">{skillNames[skill] ?? skill}</span>)}</div>
      <div className="mt-5"><div className="mb-1 flex justify-between text-xs text-slate-400"><span>Dominio</span><span>{mastery}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-sky-400 via-indigo-400 to-amber-300" style={{ width: `${mastery}%` }}/></div></div>
      <button onClick={() => onSelect(score)} className="mt-5 w-full rounded-xl bg-amber-300 px-4 py-3 font-bold text-slate-950 transition hover:bg-amber-200"><Play className="mr-2 inline" size={16}/>Practicar</button>
    </article>;
  }

  return <main className="mx-auto max-w-7xl space-y-8 p-4 text-slate-100 md:p-8">
    <header><p className="text-xs font-bold uppercase tracking-[.25em] text-amber-300">Tu camino musical</p><h1 className="mt-2 text-3xl font-black md:text-4xl">Un regreso hecho a tu medida</h1><p className="mt-2 text-slate-400">Pequeños bloques, práctica consciente y repertorio que te lleva más lejos.</p></header>
    <section className="overflow-hidden rounded-[2rem] border border-amber-200/20 bg-gradient-to-br from-amber-300/15 via-indigo-950 to-slate-950 p-5 shadow-2xl md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><span className="rounded-full bg-amber-300/15 px-3 py-1 text-xs font-bold text-amber-200"><Sparkles className="mr-1 inline" size={14}/>CLASE PERSONALIZADA</span><h2 className="mt-4 text-2xl font-black">Tu Clase de Hoy ({workout.totalMinutes} min)</h2><p className="mt-2 text-slate-300">{workout.headline}</p></div><div className="rounded-2xl bg-slate-950/50 p-4 text-center"><Clock3 className="mx-auto text-amber-300"/><strong className="mt-1 block text-2xl">15</strong><small className="text-slate-400">minutos</small></div></div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">{workout.blocks.map((block, index) => { const score = findScore(block.scoreId); return <article key={block.phase} className="rounded-2xl border border-white/10 bg-slate-950/55 p-5"><div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-widest text-amber-200">Bloque {index + 1}</span><span className="rounded-full bg-white/10 px-3 py-1 text-xs">{block.minutes} min</span></div><h3 className="mt-3 text-lg font-bold">{block.phase === 'warmup' ? 'Calentamiento' : block.phase === 'focus' ? 'Tu punto más flojo' : 'Reto de repertorio'}</h3><p className="mt-1 font-medium">{block.title}</p><p className="mt-3 min-h-12 text-sm text-slate-400">{block.reason}</p><p className="mt-3 text-xs text-sky-200">{block.recommendedMode === 'wait' ? 'Modo espera' : 'Tempo'} · {block.recommendedTempoPercent}% tempo</p><button disabled={!score} onClick={() => score && onSelect(score, { mode: block.recommendedMode, tempo: block.recommendedTempoPercent })} className="mt-4 w-full rounded-xl bg-white/10 px-4 py-3 text-left font-semibold hover:bg-white/20 disabled:opacity-40">Empezar bloque <ArrowRight className="float-right" size={18}/></button></article>; })}</div>
    </section>
    <section className="grid gap-5 lg:grid-cols-[1.4fr_.6fr]"><article className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 md:p-7"><div className="flex items-center gap-3"><BookOpen className="text-sky-300"/><div><h2 className="text-xl font-bold">Hoja de Ruta de Nivel</h2><p className="text-sm text-slate-400">Cada etapa construye sobre la anterior.</p></div></div><div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{ranks.map((rank, index) => { const state = index < activeRank ? 'done' : index === activeRank ? 'active' : 'locked'; return <div key={rank} className={`rounded-2xl border p-4 ${state === 'active' ? 'border-amber-300/50 bg-amber-300/10' : 'border-white/10 bg-slate-950/40'}`}><div className="mb-4">{state === 'done' ? <CheckCircle2 className="text-emerald-300"/> : state === 'active' ? <Sparkles className="text-amber-300"/> : <LockKeyhole className="text-slate-600"/>}</div><p className="text-xs text-slate-500">ETAPA {index + 1}</p><h3 className="mt-1 font-bold">{rank}</h3><p className="mt-2 text-xs text-slate-500">{state === 'done' ? 'Conquistada' : state === 'active' ? 'Tu etapa actual' : 'Sigue practicando'}</p></div>; })}</div></article>
      <article className="rounded-3xl border border-indigo-300/15 bg-indigo-950/40 p-5 md:p-7"><h2 className="text-xl font-bold">Suite de diagnóstico</h2><p className="mt-1 text-sm text-slate-400">4 pruebas para conocer tu punto de partida.</p><div className="my-5 flex items-end gap-2"><strong className="text-4xl text-amber-200">{done}</strong><span className="pb-1 text-slate-400">/ 4 completadas</span></div><div className="h-2 rounded-full bg-slate-800"><div className="h-2 rounded-full bg-gradient-to-r from-sky-400 to-amber-300" style={{ width: `${Math.min(100, done / 4 * 100)}%` }}/></div>{diagnostic.find((score) => !progress.completedScoreIds.includes(score.id)) && <button onClick={() => onSelect(diagnostic.find((score) => !progress.completedScoreIds.includes(score.id))!)} className="mt-5 w-full rounded-xl border border-white/15 p-3 font-semibold hover:bg-white/10">Continuar diagnóstico <ArrowRight className="float-right" size={18}/></button>}</article></section>
    <section><div className="mb-5"><p className="text-xs font-bold uppercase tracking-[.2em] text-sky-300">Aprende paso a paso</p><h2 className="mt-1 text-2xl font-black">Módulos del Curso</h2></div>{CURRICULUM_MODULES.map((module) => { const moduleScores = module.id === 'custom' ? scores.filter((score) => score.moduleId === 'custom') : ALL_SCORES.filter((score) => score.moduleId === module.id); return <div key={module.id} className="mb-8"><h3 className="mb-1 text-lg font-bold">{module.title}</h3><p className="mb-4 text-sm text-slate-400">{module.description}</p><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{moduleScores.map((score) => <ScoreCard key={score.id} score={score}/>)}</div></div>; })}</section>
    <section className="rounded-3xl border border-dashed border-sky-300/40 bg-sky-950/20 p-6 md:p-8"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-2xl font-bold">Importar tus propias canciones</h2><p className="mt-2 text-slate-400">Añade partituras MusicXML o archivos MIDI para practicar tu repertorio.</p></div><button onClick={() => picker.current?.click()} className="rounded-xl bg-sky-300 px-5 py-3 font-bold text-slate-950"><FileUp className="mr-2 inline" size={18}/>Elegir archivo</button><input ref={picker} className="hidden" type="file" accept=".musicxml,.xml,.mid,.midi" onChange={handleFile}/></div><p className="mt-4 text-xs text-slate-500">Formatos admitidos: .musicxml, .xml, .mid</p></section>
  </main>;
}
